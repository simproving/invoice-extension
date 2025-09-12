// Global content script for handling window resize notifications
(function() {
  'use strict';

  let resizeNotification = null;

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'windowResized') {
      showResizeNotification();
      sendResponse({ success: true });
    }
  });

  function showResizeNotification() {
    // Remove existing notification
    if (resizeNotification) {
      resizeNotification.remove();
    }

    // Create notification
    resizeNotification = document.createElement('div');
    resizeNotification.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: #e0e6ed;
        padding: 12px 20px;
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 500;
        z-index: 999999;
        box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.1);
        animation: slideDown 0.3s ease-out;
      ">
        📊 Trendyol-Oblio Integration Active - Window resized for side-by-side view
        <button onclick="this.parentElement.parentElement.remove()" style="
          background: none;
          border: none;
          color: #e0e6ed;
          margin-left: 10px;
          cursor: pointer;
          font-size: 16px;
          opacity: 0.8;
          transition: opacity 0.3s ease;
        " onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.8'">×</button>
      </div>
      <style>
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }
      </style>
    `;

    document.body.appendChild(resizeNotification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (resizeNotification) {
        resizeNotification.style.animation = 'slideDown 0.3s ease-out reverse';
        setTimeout(() => {
          if (resizeNotification) {
            resizeNotification.remove();
            resizeNotification = null;
          }
        }, 300);
      }
    }, 5000);
  }

  // Handle window resize events
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      // Check if this might be our extension resize
      const windowWidth = window.innerWidth;
      const screenWidth = window.screen.availWidth;
      
      // If window is approximately 75% of screen width, it might be our resize
      if (Math.abs(windowWidth - (screenWidth * 0.75)) < 50) {
        // Don't show notification for our own resize
        return;
      }
    }, 100);
  });
})();