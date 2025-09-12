# Trendyol-Oblio Invoice Integration Chrome Extension

A Chrome extension that automatically syncs invoices from Trendyol Partner Panel to Oblio accounting system.

## Features

- 🔄 Automatic invoice synchronization from Trendyol to Oblio
- 📊 Side-by-side dashboard for seamless workflow
- �️ eSmart window management (75% main + 25% extension)
- 📈 Real-time sync status and progress tracking
- � Secure crsedential storage
- 🎯 Smart duplicate detection
- ⚡ Quick sync button on Trendyol pages
- 🔄 Window restoration when closing extension

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder
5. The extension icon should appear in your toolbar

## Setup

1. Click the extension icon in your Chrome toolbar
2. Enter your Oblio credentials:
   - Email address associated with your Oblio account
   - Secret API key from Oblio dashboard
3. Click "Save Configuration"

## Usage

### Side-by-Side Mode
1. Navigate to your Trendyol Partner Panel
2. Click the extension icon to activate side-by-side mode:
   - Your main browser window will resize to 75% width (left side)
   - The extension dashboard opens at 25% width (right side)
   - Both windows work together for seamless integration
3. Configure your Oblio credentials in the Configuration section
4. Click "Sync Invoices" to start synchronization
5. Use the × button to close and restore original window size

### Quick Sync Button
1. Navigate to any invoice/orders page in Trendyol Partner Panel
2. Look for the floating "🔄 Sync to Oblio" button
3. Click it for instant synchronization of visible invoices

## Configuration

The extension stores your Oblio credentials securely using Chrome's storage API. You can update them anytime through the popup interface.

### Required Oblio API Credentials
- **Email**: Your Oblio account email
- **Secret Key**: API secret key from your Oblio dashboard

## File Structure

```
├── manifest.json          # Extension configuration
├── window.html           # Side-by-side dashboard interface
├── window.js             # Dashboard logic and window management
├── background.js         # Background service worker & window control
├── content-trendyol.js   # Trendyol page integration
├── content-global.js     # Global window resize notifications
├── config.js             # Configuration constants
├── icons/                # Extension icons
└── README.md            # This file
```

## Development

### Adding Custom Invoice Selectors

If Trendyol updates their interface, you may need to update the selectors in `content-trendyol.js`:

```javascript
const selectors = {
  orderRows: 'tr[data-testid*="order"], .order-row',
  orderId: '[data-testid*="order-id"], .order-number',
  amount: '[data-testid*="amount"], .price',
  // Add new selectors here
};
```

### Oblio API Integration

The extension uses Oblio's REST API. Update the API endpoint in `background.js` if needed:

```javascript
const response = await fetch('https://www.oblio.eu/api/docs/invoice', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${config.oblioSecret}`,
    'X-API-Email': config.oblioEmail
  }
});
```

## Troubleshooting

### Common Issues

1. **"Please navigate to Trendyol Partner panel first"**
   - Make sure you're on a Trendyol partner page before syncing

2. **"Please configure Oblio credentials first"**
   - Enter your Oblio email and secret key in the popup

3. **Invoices not detected**
   - The page might use different selectors - check browser console for errors
   - Try refreshing the Trendyol page and sync again

### Debug Mode

Open Chrome DevTools (F12) and check the Console tab for detailed error messages.

## Security

- Credentials are stored locally using Chrome's secure storage API
- No data is sent to third parties except Oblio API
- All API calls use HTTPS encryption

## License

MIT License - feel free to modify and distribute.

## Support

For issues or feature requests, please check the browser console for error messages and ensure you're using the latest version of the extension.