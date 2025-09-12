document.addEventListener('DOMContentLoaded', async () => {
  const oblioEmailInput = document.getElementById('oblioEmail');
  const oblioSecretInput = document.getElementById('oblioSecret');
  const saveConfigBtn = document.getElementById('saveConfig');
  const syncInvoicesBtn = document.getElementById('syncInvoices');
  const statusDiv = document.getElementById('status');

  // Load saved configuration
  const config = await chrome.storage.sync.get(['oblioEmail', 'oblioSecret']);
  if (config.oblioEmail) oblioEmailInput.value = config.oblioEmail;
  if (config.oblioSecret) oblioSecretInput.value = config.oblioSecret;

  // Save configuration
  saveConfigBtn.addEventListener('click', async () => {
    const email = oblioEmailInput.value.trim();
    const secret = oblioSecretInput.value.trim();

    if (!email || !secret) {
      showStatus('Please fill in all fields', 'error');
      return;
    }

    await chrome.storage.sync.set({
      oblioEmail: email,
      oblioSecret: secret
    });

    showStatus('Configuration saved successfully!', 'success');
  });

  // Sync invoices
  syncInvoicesBtn.addEventListener('click', async () => {
    const config = await chrome.storage.sync.get(['oblioEmail', 'oblioSecret']);
    
    if (!config.oblioEmail || !config.oblioSecret) {
      showStatus('Please configure Oblio credentials first', 'error');
      return;
    }

    showStatus('Syncing invoices...', 'success');

    try {
      // Send message to background script to start sync
      const response = await chrome.runtime.sendMessage({
        action: 'syncInvoices',
        config: config
      });

      if (response.success) {
        showStatus(`Successfully synced ${response.count} invoices`, 'success');
      } else {
        showStatus(`Sync failed: ${response.error}`, 'error');
      }
    } catch (error) {
      showStatus(`Error: ${error.message}`, 'error');
    }
  });

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';
    
    setTimeout(() => {
      statusDiv.style.display = 'none';
    }, 3000);
  }
});