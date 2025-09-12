// Background script for handling API calls and coordination
let extensionWindow = null;

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
  // Check if window already exists
  if (extensionWindow) {
    try {
      // Try to focus existing window
      await chrome.windows.update(extensionWindow.id, { focused: true });
      return;
    } catch (error) {
      // Window was closed, create new one
      extensionWindow = null;
    }
  }

  // Get current window to resize it
  const currentWindow = await chrome.windows.getCurrent();

  // Store original window state for restoration (only if not already stored)
  if (!originalWindowState) {
    originalWindowState = {
      id: currentWindow.id,
      left: currentWindow.left,
      top: currentWindow.top,
      width: currentWindow.width,
      height: currentWindow.height,
      state: currentWindow.state
    };
  }

  // First, maximize the window to get full screen dimensions
  await chrome.windows.update(currentWindow.id, {
    state: 'maximized'
  });

  // Small delay to ensure maximization completes
  await new Promise(resolve => setTimeout(resolve, 100));

  // Get the maximized window to calculate proper screen dimensions
  const maximizedWindow = await chrome.windows.get(currentWindow.id);

  // Get actual screen dimensions from maximized window
  const screenWidth = maximizedWindow.width;
  const screenHeight = maximizedWindow.height;

  // Calculate dimensions for side-by-side layout
  const mainWindowWidth = Math.floor(screenWidth * 0.75);
  const extensionWindowWidth = Math.floor(screenWidth * 0.25);

  // Resize current window to 75% width (left side)
  await chrome.windows.update(currentWindow.id, {
    left: 0,
    top: 0,
    width: mainWindowWidth,
    height: screenHeight,
    state: 'normal'
  });

  // Notify the current tab about the resize
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, windowId: currentWindow.id });
    if (activeTab) {
      chrome.tabs.sendMessage(activeTab.id, { action: 'windowResized' }).catch(() => {
        // Ignore errors if content script not loaded
      });
    }
  } catch (error) {
    // Ignore errors
  }

  // Create extension window at 25% width (right side)
  const window = await chrome.windows.create({
    url: chrome.runtime.getURL('window.html'),
    type: 'popup',
    width: extensionWindowWidth,
    height: screenHeight,
    left: mainWindowWidth,
    top: 0,
    focused: true
  });

  extensionWindow = window;
});

// Clean up window reference when closed
chrome.windows.onRemoved.addListener(async (windowId) => {
  if (extensionWindow && extensionWindow.id === windowId) {
    extensionWindow = null;
    // Restore original window when extension window is closed
    await restoreOriginalWindow();
  }
});

async function restoreOriginalWindow() {
  if (originalWindowState) {
    try {
      await chrome.windows.update(originalWindowState.id, {
        left: originalWindowState.left,
        top: originalWindowState.top,
        width: originalWindowState.width,
        height: originalWindowState.height,
        state: originalWindowState.state,
        focused: true
      });
      originalWindowState = null;
    } catch (error) {
      console.error('Failed to restore original window:', error);
      // Reset the state even if restore failed
      originalWindowState = null;
    }
  }
}

let originalWindowState = null;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'syncInvoices') {
    handleInvoiceSync(request.config)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }

  if (request.action === 'closeExtension') {
    restoreOriginalWindow()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function handleInvoiceSync(config) {
  try {
    // Get active tab to check if we're on Trendyol
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url.includes('partner.trendyol.com')) {
      throw new Error('Please navigate to Trendyol Partner panel first');
    }

    // Inject script to extract invoice data from Trendyol
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: extractTrendyolInvoices
    });

    const invoices = results[0].result;

    if (!invoices || invoices.length === 0) {
      return { success: true, count: 0, message: 'No new invoices found' };
    }

    // Send invoices to Oblio
    const syncedCount = await syncToOblio(invoices, config);

    return { success: true, count: syncedCount };
  } catch (error) {
    console.error('Sync error:', error);
    throw error;
  }
}

function extractTrendyolInvoices() {
  // This function runs in the context of the Trendyol page
  const invoices = [];

  // Look for invoice elements on the page
  const invoiceElements = document.querySelectorAll('[data-testid*="invoice"], .invoice-row, .order-item');

  invoiceElements.forEach(element => {
    try {
      const invoice = {
        orderId: extractText(element, '[data-testid*="order-id"], .order-id'),
        amount: extractText(element, '[data-testid*="amount"], .amount, .price'),
        date: extractText(element, '[data-testid*="date"], .date'),
        customerName: extractText(element, '[data-testid*="customer"], .customer-name'),
        status: extractText(element, '[data-testid*="status"], .status'),
        timestamp: Date.now()
      };

      if (invoice.orderId && invoice.amount) {
        invoices.push(invoice);
      }
    } catch (error) {
      console.warn('Failed to extract invoice data:', error);
    }
  });

  return invoices;
}

function extractText(parent, selector) {
  const element = parent.querySelector(selector);
  return element ? element.textContent.trim() : '';
}

async function syncToOblio(invoices, config) {
  let syncedCount = 0;

  for (const invoice of invoices) {
    try {
      // Check if invoice already exists in storage
      const existingInvoices = await chrome.storage.local.get(['syncedInvoices']);
      const synced = existingInvoices.syncedInvoices || [];

      if (synced.includes(invoice.orderId)) {
        continue; // Skip already synced invoices
      }

      // Prepare Oblio invoice data
      const oblioInvoice = {
        cif: config.oblioEmail,
        client: {
          name: invoice.customerName || 'Trendyol Customer',
          code: invoice.orderId
        },
        issueDate: formatDate(invoice.date),
        dueDate: formatDate(invoice.date, 30), // 30 days from issue
        currency: 'RON',
        products: [{
          name: `Trendyol Order ${invoice.orderId}`,
          code: invoice.orderId,
          price: parseFloat(invoice.amount.replace(/[^\d.,]/g, '').replace(',', '.')),
          measuringUnit: 'buc',
          quantity: 1,
          vatName: 'Normala',
          vatPercentage: 19,
          vatIncluded: true
        }]
      };

      // Send to Oblio API (mock implementation)
      const success = await sendToOblioAPI(oblioInvoice, config);

      if (success) {
        synced.push(invoice.orderId);
        await chrome.storage.local.set({ syncedInvoices: synced });
        syncedCount++;
      }
    } catch (error) {
      console.error(`Failed to sync invoice ${invoice.orderId}:`, error);
    }
  }

  return syncedCount;
}

async function sendToOblioAPI(invoice, config) {
  // Mock Oblio API call - replace with actual Oblio API endpoint
  try {
    const response = await fetch('https://www.oblio.eu/api/docs/invoice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.oblioSecret}`,
        'X-API-Email': config.oblioEmail
      },
      body: JSON.stringify(invoice)
    });

    return response.ok;
  } catch (error) {
    console.error('Oblio API error:', error);
    return false;
  }
}

function formatDate(dateStr, addDays = 0) {
  let date;
  if (dateStr) {
    date = new Date(dateStr);
  } else {
    date = new Date();
  }

  if (addDays) {
    date.setDate(date.getDate() + addDays);
  }

  return date.toISOString().split('T')[0];
}