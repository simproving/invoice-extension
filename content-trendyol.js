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
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: #e0e6ed;
        padding: 10px 15px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        z-index: 10000;
        box-shadow: 0 4px 15px rgba(0,0,0,0.5);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.1);
        animation: slideIn 0.3s ease-out;
      ">
        📊 Side-by-Side Mode Active
        <div style="font-size: 11px; opacity: 0.9; margin-top: 2px; color: #9ca3af;">
          Oblio Integration Ready
        </div>
      </div>
      <style>
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      </style>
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
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 12px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.5);
      backdrop-filter: blur(10px);
      transition: all 0.3s ease;
    `;
    
    // Add hover effects
    syncButton.addEventListener('mouseenter', () => {
      syncButton.style.background = 'linear-gradient(135deg, #34d399 0%, #10b981 100%)';
      syncButton.style.transform = 'translateY(-2px)';
      syncButton.style.boxShadow = '0 6px 16px rgba(16, 185, 129, 0.4)';
    });
    
    syncButton.addEventListener('mouseleave', () => {
      if (!syncButton.disabled) {
        syncButton.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
        syncButton.style.transform = 'translateY(0)';
        syncButton.style.boxShadow = '0 4px 12px rgba(0,0,0,0.5)';
      }
    });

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