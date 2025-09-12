// Content script for Trendyol partner panel
(function() {
  'use strict';

  // Add visual indicator when extension is active
  function addExtensionIndicator() {
    if (document.getElementById('trendyol-oblio-indicator')) return;
    
    const indicator = document.createElement('div');
    indicator.id = 'trendyol-oblio-indicator';
    indicator.innerHTML = `
      <div style="
        position: fixed;
        top: 10px;
        right: 10px;
        background: #007cba;
        color: white;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 12px;
        z-index: 10000;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      ">
        📊 Oblio Integration Active
      </div>
    `;
    document.body.appendChild(indicator);
  }

  // Monitor for invoice-related pages
  function monitorInvoicePages() {
    const currentUrl = window.location.href;
    
    if (currentUrl.includes('orders') || currentUrl.includes('invoice') || currentUrl.includes('financial')) {
      addSyncButton();
    }
  }

  // Add quick sync button to invoice pages
  function addSyncButton() {
    if (document.getElementById('quick-sync-btn')) return;
    
    const syncButton = document.createElement('button');
    syncButton.id = 'quick-sync-btn';
    syncButton.innerHTML = '🔄 Sync to Oblio';
    syncButton.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #28a745;
      color: white;
      border: none;
      padding: 12px 20px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      transition: all 0.3s ease;
    `;
    
    syncButton.addEventListener('click', async () => {
      syncButton.innerHTML = '⏳ Syncing...';
      syncButton.disabled = true;
      
      try {
        const response = await chrome.runtime.sendMessage({
          action: 'quickSync',
          invoices: extractCurrentPageInvoices()
        });
        
        if (response.success) {
          syncButton.innerHTML = '✅ Synced!';
          setTimeout(() => {
            syncButton.innerHTML = '🔄 Sync to Oblio';
            syncButton.disabled = false;
          }, 2000);
        } else {
          throw new Error(response.error);
        }
      } catch (error) {
        syncButton.innerHTML = '❌ Failed';
        console.error('Sync failed:', error);
        setTimeout(() => {
          syncButton.innerHTML = '🔄 Sync to Oblio';
          syncButton.disabled = false;
        }, 2000);
      }
    });
    
    document.body.appendChild(syncButton);
  }

  // Extract invoice data from current page
  function extractCurrentPageInvoices() {
    const invoices = [];
    
    // Common selectors for Trendyol invoice data
    const selectors = {
      orderRows: 'tr[data-testid*="order"], .order-row, .invoice-item',
      orderId: '[data-testid*="order-id"], .order-number, .order-id',
      amount: '[data-testid*="amount"], .amount, .price, .total',
      date: '[data-testid*="date"], .date, .order-date',
      customer: '[data-testid*="customer"], .customer, .buyer-name',
      status: '[data-testid*="status"], .status, .order-status'
    };
    
    const orderElements = document.querySelectorAll(selectors.orderRows);
    
    orderElements.forEach(row => {
      try {
        const invoice = {
          orderId: getTextContent(row, selectors.orderId),
          amount: getTextContent(row, selectors.amount),
          date: getTextContent(row, selectors.date),
          customerName: getTextContent(row, selectors.customer),
          status: getTextContent(row, selectors.status),
          extractedAt: new Date().toISOString()
        };
        
        // Only add if we have essential data
        if (invoice.orderId && invoice.amount) {
          invoices.push(invoice);
        }
      } catch (error) {
        console.warn('Failed to extract invoice from row:', error);
      }
    });
    
    return invoices;
  }

  function getTextContent(parent, selector) {
    const element = parent.querySelector(selector);
    return element ? element.textContent.trim() : '';
  }

  // Initialize when page loads
  function initialize() {
    addExtensionIndicator();
    monitorInvoicePages();
    
    // Re-check when URL changes (SPA navigation)
    let lastUrl = location.href;
    new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        lastUrl = url;
        setTimeout(monitorInvoicePages, 1000); // Delay for page load
      }
    }).observe(document, { subtree: true, childList: true });
  }

  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();