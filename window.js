document.addEventListener('DOMContentLoaded', async () => {
  // DOM elements
  const oblioEmailInput = document.getElementById('oblioEmail');
  const oblioSecretInput = document.getElementById('oblioSecret');
  const saveConfigBtn = document.getElementById('saveConfig');
  const syncInvoicesBtn = document.getElementById('syncInvoices');
  const configStatusDiv = document.getElementById('configStatus');
  const syncStatusDiv = document.getElementById('syncStatus');
  const syncText = document.getElementById('syncText');
  const syncLoader = document.getElementById('syncLoader');
  const totalSyncedSpan = document.getElementById('totalSynced');
  const lastSyncTimeSpan = document.getElementById('lastSyncTime');
  const syncHistoryDiv = document.getElementById('syncHistory');

  // Initialize the interface
  await initializeInterface();

  // Event listeners
  saveConfigBtn.addEventListener('click', handleSaveConfig);
  syncInvoicesBtn.addEventListener('click', handleSyncInvoices);
  document.getElementById('closeBtn').addEventListener('click', handleClose);

  async function initializeInterface() {
    // Load saved configuration
    const config = await chrome.storage.sync.get(['oblioEmail', 'oblioSecret']);
    if (config.oblioEmail) oblioEmailInput.value = config.oblioEmail;
    if (config.oblioSecret) oblioSecretInput.value = config.oblioSecret;

    // Load sync statistics
    await updateSyncStats();
    await loadSyncHistory();
  }

  async function handleSaveConfig() {
    const email = oblioEmailInput.value.trim();
    const secret = oblioSecretInput.value.trim();

    if (!email || !secret) {
      showStatus(configStatusDiv, 'Please fill in all fields', 'error');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showStatus(configStatusDiv, 'Please enter a valid email address', 'error');
      return;
    }

    try {
      await chrome.storage.sync.set({
        oblioEmail: email,
        oblioSecret: secret
      });

      showStatus(configStatusDiv, '✅ Configuration saved successfully!', 'success');
      
      // Add to history
      await addToHistory('Configuration updated', 'success');
      await loadSyncHistory();
    } catch (error) {
      showStatus(configStatusDiv, `❌ Failed to save: ${error.message}`, 'error');
    }
  }

  async function handleSyncInvoices() {
    const config = await chrome.storage.sync.get(['oblioEmail', 'oblioSecret']);
    
    if (!config.oblioEmail || !config.oblioSecret) {
      showStatus(syncStatusDiv, '⚠️ Please configure Oblio credentials first', 'error');
      return;
    }

    // Update UI to show loading state
    setSyncLoading(true);
    showStatus(syncStatusDiv, '🔄 Checking Trendyol page...', 'info');

    try {
      // Check if user is on Trendyol
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab.url.includes('partner.trendyol.com')) {
        showStatus(syncStatusDiv, '⚠️ Please navigate to Trendyol Partner panel first', 'error');
        setSyncLoading(false);
        return;
      }

      showStatus(syncStatusDiv, '📊 Extracting invoice data...', 'info');

      // Send message to background script to start sync
      const response = await chrome.runtime.sendMessage({
        action: 'syncInvoices',
        config: config
      });

      if (response.success) {
        const message = response.count > 0 
          ? `✅ Successfully synced ${response.count} invoices`
          : '✅ No new invoices to sync';
        
        showStatus(syncStatusDiv, message, 'success');
        
        // Update stats and history
        await updateSyncStats();
        await addToHistory(`Synced ${response.count} invoices`, 'success');
        await loadSyncHistory();
      } else {
        showStatus(syncStatusDiv, `❌ Sync failed: ${response.error}`, 'error');
        await addToHistory(`Sync failed: ${response.error}`, 'error');
        await loadSyncHistory();
      }
    } catch (error) {
      showStatus(syncStatusDiv, `❌ Error: ${error.message}`, 'error');
      await addToHistory(`Error: ${error.message}`, 'error');
      await loadSyncHistory();
    } finally {
      setSyncLoading(false);
    }
  }

  function setSyncLoading(loading) {
    if (loading) {
      syncText.classList.add('hidden');
      syncLoader.classList.remove('hidden');
      syncInvoicesBtn.disabled = true;
    } else {
      syncText.classList.remove('hidden');
      syncLoader.classList.add('hidden');
      syncInvoicesBtn.disabled = false;
    }
  }

  async function updateSyncStats() {
    try {
      const data = await chrome.storage.local.get(['syncedInvoices', 'lastSync']);
      const syncedInvoices = data.syncedInvoices || [];
      const lastSync = data.lastSync;

      totalSyncedSpan.textContent = syncedInvoices.length;
      
      if (lastSync) {
        const date = new Date(lastSync);
        lastSyncTimeSpan.textContent = date.toLocaleDateString();
      } else {
        lastSyncTimeSpan.textContent = 'Never';
      }
    } catch (error) {
      console.error('Failed to update sync stats:', error);
    }
  }

  async function addToHistory(message, type) {
    try {
      const data = await chrome.storage.local.get(['syncHistory']);
      const history = data.syncHistory || [];
      
      history.unshift({
        message,
        type,
        timestamp: Date.now()
      });

      // Keep only last 20 entries
      const trimmedHistory = history.slice(0, 20);
      
      await chrome.storage.local.set({ 
        syncHistory: trimmedHistory,
        lastSync: Date.now()
      });
    } catch (error) {
      console.error('Failed to add to history:', error);
    }
  }

  async function loadSyncHistory() {
    try {
      const data = await chrome.storage.local.get(['syncHistory']);
      const history = data.syncHistory || [];

      if (history.length === 0) {
        syncHistoryDiv.innerHTML = `
          <div class="history-item">
            <div>No sync history yet</div>
            <div class="history-time">Start by configuring your Oblio credentials</div>
          </div>
        `;
        return;
      }

      syncHistoryDiv.innerHTML = history.map(item => {
        const date = new Date(item.timestamp);
        const timeStr = date.toLocaleString();
        const icon = item.type === 'success' ? '✅' : item.type === 'error' ? '❌' : 'ℹ️';
        
        return `
          <div class="history-item">
            <div>${icon} ${item.message}</div>
            <div class="history-time">${timeStr}</div>
          </div>
        `;
      }).join('');
    } catch (error) {
      console.error('Failed to load sync history:', error);
    }
  }

  function showStatus(element, message, type) {
    element.textContent = message;
    element.className = `status ${type}`;
    element.classList.remove('hidden');
    
    // Auto-hide after 5 seconds for success messages
    if (type === 'success') {
      setTimeout(() => {
        element.classList.add('hidden');
      }, 5000);
    }
  }

  async function handleClose() {
    // Send message to background to restore original window
    try {
      await chrome.runtime.sendMessage({ action: 'closeExtension' });
    } catch (error) {
      console.error('Failed to restore window:', error);
    }
    window.close();
  }

  // Update stats periodically
  setInterval(updateSyncStats, 30000); // Every 30 seconds
});