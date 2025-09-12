// Configuration constants for the extension
const CONFIG = {
  // Oblio API endpoints
  OBLIO_API_BASE: 'https://www.oblio.eu/api',
  OBLIO_INVOICE_ENDPOINT: '/docs/invoice',
  
  // Trendyol selectors (update these if Trendyol changes their UI)
  TRENDYOL_SELECTORS: {
    // Order/Invoice containers
    orderRows: [
      'tr[data-testid*="order"]',
      '.order-row',
      '.invoice-item',
      '.order-item',
      '[class*="order-list"] tr'
    ],
    
    // Order ID selectors
    orderId: [
      '[data-testid*="order-id"]',
      '.order-number',
      '.order-id',
      '[class*="order-number"]',
      'td:first-child'
    ],
    
    // Amount/Price selectors
    amount: [
      '[data-testid*="amount"]',
      '.amount',
      '.price',
      '.total',
      '[class*="price"]',
      '[class*="amount"]'
    ],
    
    // Date selectors
    date: [
      '[data-testid*="date"]',
      '.date',
      '.order-date',
      '[class*="date"]',
      'time'
    ],
    
    // Customer name selectors
    customer: [
      '[data-testid*="customer"]',
      '.customer',
      '.buyer-name',
      '[class*="customer"]',
      '[class*="buyer"]'
    ],
    
    // Status selectors
    status: [
      '[data-testid*="status"]',
      '.status',
      '.order-status',
      '[class*="status"]'
    ]
  },
  
  // Default invoice settings
  INVOICE_DEFAULTS: {
    currency: 'RON',
    vatPercentage: 19,
    vatIncluded: true,
    measuringUnit: 'buc',
    quantity: 1,
    dueDays: 30
  },
  
  // Extension settings
  EXTENSION: {
    syncBatchSize: 10, // Number of invoices to sync at once
    retryAttempts: 3,
    retryDelay: 1000, // ms
    storageKeys: {
      oblioEmail: 'oblioEmail',
      oblioSecret: 'oblioSecret',
      syncedInvoices: 'syncedInvoices',
      lastSync: 'lastSync'
    }
  }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}