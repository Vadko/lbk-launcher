import { t } from '@/shared/i18n/i18n';
import { isResizeObserverNotice } from './isResizeObserverNotice';

/**
 * Global error handlers for uncaught errors and unhandled promise rejections
 */

let errorDisplayed = false;

function showErrorScreen(title: string, message: string, stack?: string): void {
  // Prevent showing multiple error screens
  if (errorDisplayed) {
    return;
  }
  errorDisplayed = true;

  // Log to console
  console.error(`[GlobalErrorHandler] ${title}:`, message);
  if (stack) {
    console.error('[GlobalErrorHandler] Stack:', stack);
  }

  // Send to main process
  if (window.api?.logError) {
    window.api.logError(`[${title}] ${message}`, stack || '');
  }

  // Create error screen
  const errorScreen = document.createElement('div');
  errorScreen.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 999999;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #0a0e14;
    color: #e0e0e0;
    font-family: system-ui, -apple-system, sans-serif;
    padding: 40px;
  `;

  errorScreen.innerHTML = `
    <div style="
      max-width: 800px;
      width: 100%;
      background-color: #141922;
      border-radius: 12px;
      padding: 32px;
      border: 1px solid #1e2530;
    ">
      <h1 style="
        font-size: 24px;
        font-weight: bold;
        margin-bottom: 16px;
        color: #ff6b6b;
      ">${title}</h1>

      <p style="
        font-size: 16px;
        margin-bottom: 24px;
        line-height: 1.5;
      ">
        ${t('crashScreen.intro')}
      </p>

      <button id="send-logs-btn" style="
        padding: 14px 24px;
        font-size: 14px;
        font-weight: bold;
        background-color: #a8cf96;
        color: #121213;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        text-align: center;
        width: 100%;
        margin-bottom: 24px;
      ">${t('crashScreen.sendReport')}</button>

      <div id="send-logs-form" style="display: none; margin-bottom: 24px;">
        <textarea id="send-logs-message" placeholder="${t('crashScreen.messagePlaceholder')}" style="
          width: 100%;
          padding: 12px;
          background-color: #0f1419;
          border: 1px solid #1e2530;
          border-radius: 8px;
          color: #e0e0e0;
          font-size: 14px;
          resize: none;
          height: 80px;
          margin-bottom: 12px;
          box-sizing: border-box;
        "></textarea>
        <button id="send-logs-submit" style="
          padding: 12px 24px;
          font-size: 14px;
          font-weight: bold;
          background-color: #a8cf96;
          color: #121213;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          width: 100%;
        ">${t('crashScreen.send')}</button>
        <p id="send-logs-status" style="
          font-size: 12px;
          margin-top: 8px;
          text-align: center;
          color: #939296;
        "></p>
      </div>

      <div style="
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 32px;
      ">
        <button id="reload-btn" style="
          padding: 14px 24px;
          font-size: 14px;
          font-weight: 500;
          background-color: #4a9eff;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          text-align: left;
        ">
          <div style="font-weight: bold; margin-bottom: 4px;">${t('crashScreen.reload')}</div>
          <div style="font-size: 12px; opacity: 0.9;">${t('crashScreen.reloadHint')}</div>
        </button>

        <button id="clear-cache-only-btn" style="
          padding: 14px 24px;
          font-size: 14px;
          font-weight: 500;
          background-color: #ffa834;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          text-align: left;
        ">
          <div style="font-weight: bold; margin-bottom: 4px;">${t('crashScreen.clearCache')}</div>
          <div style="font-size: 12px; opacity: 0.9;">${t('crashScreen.clearCacheHint')}</div>
        </button>

        <button id="clear-all-data-btn" style="
          padding: 14px 24px;
          font-size: 14px;
          font-weight: 500;
          background-color: #ff6b6b;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          text-align: left;
        ">
          <div style="font-weight: bold; margin-bottom: 4px;">${t('crashScreen.clearAll')}</div>
          <div style="font-size: 12px; opacity: 0.9;">${t('crashScreen.clearAllHint')}</div>
        </button>
      </div>

      <details style="
        background-color: #0f1419;
        padding: 16px;
        border-radius: 8px;
        border: 1px solid #1e2530;
      ">
        <summary style="
          cursor: pointer;
          font-weight: 500;
          margin-bottom: 12px;
          user-select: none;
        ">${t('crashScreen.techInfo')}</summary>

        <div style="font-size: 12px; font-family: monospace;">
          <strong style="color: #ff6b6b;">${t('crashScreen.errorLabel')}</strong>
          <pre style="
            margin-top: 8px;
            padding: 12px;
            background-color: #000;
            border-radius: 4px;
            overflow: auto;
            white-space: pre-wrap;
            word-break: break-word;
          ">${message}</pre>

          ${
            stack
              ? `
            <strong style="color: #ffd93d; display: block; margin-top: 16px;">Stack trace:</strong>
            <pre style="
              margin-top: 8px;
              padding: 12px;
              background-color: #000;
              border-radius: 4px;
              overflow: auto;
              white-space: pre-wrap;
              word-break: break-word;
              font-size: 11px;
            ">${stack}</pre>
          `
              : ''
          }
        </div>
      </details>
    </div>
  `;

  // Add to DOM
  document.body.appendChild(errorScreen);

  // Add button handlers
  const reloadBtn = errorScreen.querySelector('#reload-btn');
  const clearCacheOnlyBtn = errorScreen.querySelector('#clear-cache-only-btn');
  const clearAllDataBtn = errorScreen.querySelector('#clear-all-data-btn');

  const sendLogsBtn = errorScreen.querySelector(
    '#send-logs-btn'
  ) as HTMLButtonElement | null;
  const sendLogsForm = errorScreen.querySelector('#send-logs-form') as HTMLElement | null;
  const sendLogsMessage = errorScreen.querySelector(
    '#send-logs-message'
  ) as HTMLTextAreaElement | null;
  const sendLogsSubmit = errorScreen.querySelector(
    '#send-logs-submit'
  ) as HTMLButtonElement | null;
  const sendLogsStatus = errorScreen.querySelector(
    '#send-logs-status'
  ) as HTMLElement | null;

  sendLogsBtn?.addEventListener('click', () => {
    if (sendLogsForm) {
      sendLogsForm.style.display = 'block';
    }
    sendLogsBtn.style.display = 'none';
  });

  sendLogsSubmit?.addEventListener('click', async () => {
    if (!sendLogsSubmit || !sendLogsStatus) {
      return;
    }
    sendLogsSubmit.disabled = true;
    sendLogsSubmit.textContent = t('crashScreen.sending');
    sendLogsStatus.textContent = '';

    try {
      const crashReason = `${title}: ${message}${stack ? '\n' + stack : ''}`;
      const userMessage = sendLogsMessage?.value?.trim() || '';
      const result = await window.electronAPI?.submitLogs(userMessage, crashReason);

      if (result?.success) {
        sendLogsStatus.style.color = '#a8cf96';
        sendLogsStatus.textContent = t('crashScreen.sent');
        sendLogsSubmit.style.display = 'none';
      } else {
        sendLogsStatus.style.color = '#ff6b6b';
        sendLogsStatus.textContent =
          result?.error === 'rate_limit'
            ? t('crashScreen.rateLimited')
            : t('crashScreen.sendFailed');
        sendLogsSubmit.disabled = false;
        sendLogsSubmit.textContent = t('crashScreen.send');
      }
    } catch {
      sendLogsStatus.style.color = '#ff6b6b';
      sendLogsStatus.textContent = t('crashScreen.networkError');
      sendLogsSubmit.disabled = false;
      sendLogsSubmit.textContent = t('crashScreen.send');
    }
  });

  reloadBtn?.addEventListener('click', () => {
    window.location.reload();
  });

  clearCacheOnlyBtn?.addEventListener('click', () => {
    if (window.api?.clearCacheOnly) {
      window.api.clearCacheOnly().then(() => {
        // App will restart automatically
      });
    } else {
      window.location.reload();
    }
  });

  clearAllDataBtn?.addEventListener('click', () => {
    if (window.api?.clearAllData) {
      window.api.clearAllData().then(() => {
        // App will restart automatically
      });
    } else {
      window.location.reload();
    }
  });
}

export function initGlobalErrorHandlers(): void {
  // Handle uncaught errors
  window.addEventListener('error', (event) => {
    if (isResizeObserverNotice(event)) {
      event.preventDefault();
      return;
    }

    console.error('[GlobalErrorHandler] Uncaught error:', event.error);

    showErrorScreen(
      t('crashScreen.uncaughtError'),
      event.error?.message || event.message || 'Unknown error',
      event.error?.stack
    );

    // Prevent default error handling
    event.preventDefault();
  });

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[GlobalErrorHandler] Unhandled promise rejection:', event.reason);

    const message =
      event.reason?.message || event.reason?.toString() || 'Unknown rejection';
    const stack = event.reason?.stack;

    showErrorScreen(t('crashScreen.unhandledRejection'), message, stack);

    // Prevent default error handling
    event.preventDefault();
  });

  console.log('[GlobalErrorHandler] Global error handlers initialized');
}
