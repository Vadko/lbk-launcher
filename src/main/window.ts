import * as Sentry from '@sentry/electron/main';
import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron';
import { join } from 'path';
import { declinePendingRunInstallers } from './installer/run-decisions';
import {
  applyLiquidGlass,
  isLiquidGlassSupported,
  removeLiquidGlass,
} from './liquid-glass';
import { stopReviewEvents } from './review-events';
import { destroyCaptchaWindow } from './turnstile/window';
import { openExternalUrl } from './utils/open-external';
import { isLinux, isMacOS, supportsMacOSLiquidGlass } from './utils/platform';
import { readRendererSetting } from './utils/store-storage';
import { getIcon } from './utils/theme';

let mainWindow: BrowserWindow | null = null;
let liquidGlassId: number | null = null;
// Set by the page's renderer-ready once its listeners are up; a push sent to a loading page is lost
let isPageReady = false;
// The latest push per channel that came while the page was not ready
const heldForPage = new Map<string, unknown[]>();

// lib/electron-router-dom.ts reads the window id `main` from this hash; importing it here would load React in main
function loadMainPage(window: BrowserWindow): void {
  const devServerUrl = process.env.ELECTRON_RENDERER_URL;
  if (!app.isPackaged && devServerUrl) {
    window.loadURL(`${devServerUrl}/#/main`);
  } else {
    window.loadFile(join(app.getAppPath(), 'out/renderer/index.html'), { hash: '/main' });
  }
}

export async function createMainWindow(): Promise<BrowserWindow> {
  console.log('[Window] Creating main window...');

  // macOS-only: force native appearance to dark so Liquid Glass renders dark
  // even when the system is in light mode. On Windows/Linux leaving themeSource
  // as 'system' lets nativeTheme.shouldUseDarkColors reflect the actual system
  // theme, which the tray/window icon swap depends on.
  if (isMacOS()) {
    nativeTheme.themeSource = 'dark';
  }

  // Check if liquid glass is supported and get user preference
  const isSupported = supportsMacOSLiquidGlass();

  isPageReady = false;
  mainWindow = new BrowserWindow({
    name: 'main',
    windowStatePersistence: true,
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    resizable: true,
    frame: false,
    roundedCorners: !isLinux(),
    show: false, // Don't show until liquid glass is applied
    transparent: isSupported, // Enable transparency for liquid glass on macOS 26+
    backgroundColor: isSupported ? undefined : '#050b14', // No background color when transparent
    vibrancy: undefined, // Must be undefined for liquid glass
    icon: getIcon('window'),
    webPreferences: {
      preload: join(app.getAppPath(), 'out/preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      // Disable web security in dev mode to allow cross-origin requests (R2 images)
      webSecurity: app.isPackaged,
    },
  });

  // The frameless window hides the traffic lights; macOS keeps its own window controls on every version.
  if (isMacOS()) {
    mainWindow.setWindowButtonVisibility(true);
  }

  loadMainPage(mainWindow);

  // Open DevTools in development
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  // open target="_blank" links in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalUrl(url).catch((error) => {
      console.error('[Window] openExternalUrl failed:', error);
    });
    return { action: 'deny' };
  });

  // Track loading progress
  mainWindow.webContents.on('did-start-loading', () => {
    console.log('[Window] Started loading renderer');
  });

  mainWindow.webContents.on('did-start-navigation', ({ isMainFrame, isSameDocument }) => {
    if (isMainFrame && !isSameDocument) {
      isPageReady = false;
      stopReviewEvents();
      declinePendingRunInstallers();
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Window] Finished loading renderer');
  });

  mainWindow.webContents.on('dom-ready', () => {
    console.log('[Window] DOM ready');
  });

  // Error handling for renderer process
  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL) => {
      console.error('[Window] Failed to load:', {
        errorCode,
        errorDescription,
        validatedURL,
      });
      // Show window anyway so user can see the error
      mainWindow?.show();
    }
  );

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    isPageReady = false;
    stopReviewEvents();
    declinePendingRunInstallers();
    console.error('[Window] Render process gone:', details);
    Sentry.captureMessage(`Render process gone: ${details.reason}`, {
      level: 'fatal',
      extra: { exitCode: details.exitCode, reason: details.reason },
    });
    if (details.reason !== 'clean-exit') {
      mainWindow?.reload();
    }
  });

  mainWindow.on('closed', async () => {
    isPageReady = false;
    stopReviewEvents();
    declinePendingRunInstallers();
    destroyCaptchaWindow();
    // Clean up liquid glass if it was applied
    if (liquidGlassId) {
      await removeLiquidGlass(liquidGlassId);
      liquidGlassId = null;
    }
    mainWindow = null;
  });

  // Send maximize state to the renderer
  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true);
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false);
  });

  // Fallback timeout to show window if ready-to-show doesn't fire
  // This prevents black screen if renderer fails to load
  let windowShown = false;
  const showTimeout = setTimeout(() => {
    if (!windowShown && mainWindow && !mainWindow.isDestroyed()) {
      console.warn('[Window] Timeout reached (5s), showing window anyway');
      mainWindow.show();
      windowShown = true;
    }
  }, 5000); // Show after 5 seconds if ready-to-show hasn't fired

  // Apply liquid glass immediately after window is ready (if supported)
  mainWindow.once('ready-to-show', async () => {
    console.log('[Window] ready-to-show event fired');
    clearTimeout(showTimeout);
    if (isSupported) {
      // Read user preference directly from settings file
      const liquidGlassPreference = readRendererSetting('liquidGlassEnabled', true);
      console.log(
        '[Window] Applying liquid glass on ready-to-show, preference:',
        liquidGlassPreference
      );
      liquidGlassId = await applyLiquidGlass(mainWindow!, liquidGlassPreference);
      console.log('[Window] Liquid glass applied with ID:', liquidGlassId);
    }
    // Show window after liquid glass is applied (or immediately if not supported)
    if (!windowShown && mainWindow && !mainWindow.isDestroyed()) {
      console.log('[Window] Showing window');
      mainWindow.show();
      windowShown = true;
    }
  });

  return mainWindow;
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

export function showMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    // macOS outlives its last window; the tray and notifications reopen it like the Dock.
    createMainWindow().catch((error) => {
      console.error('[Window] Failed to recreate main window:', error);
    });
    return;
  }
  mainWindow.show();
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.focus();
}

export function sendToRenderer(channel: string, ...args: unknown[]): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, ...args);
  }
}

// For a push the page must not miss, such as a notification click that had to recreate or reload the window
export function sendToReadyPage(channel: string, ...args: unknown[]): void {
  if (isPageReady) {
    sendToRenderer(channel, ...args);
  } else {
    heldForPage.set(channel, args);
  }
}

export function markPageReady(): void {
  isPageReady = true;
  for (const [channel, args] of heldForPage) {
    sendToRenderer(channel, ...args);
  }
  heldForPage.clear();
}

// IPC handler for toggling liquid glass
ipcMain.handle('liquid-glass:toggle', async (_event, enabled: boolean) => {
  if (!mainWindow) {
    return;
  }

  if (enabled && supportsMacOSLiquidGlass()) {
    // Apply liquid glass if not already applied
    if (!liquidGlassId) {
      liquidGlassId = await applyLiquidGlass(mainWindow, true);
    }
  } else {
    // Remove liquid glass if applied
    if (liquidGlassId) {
      await removeLiquidGlass(liquidGlassId);
      liquidGlassId = null;
    }
  }
});

// IPC handler to check if liquid glass is supported
ipcMain.handle('liquid-glass:is-supported', () => isLiquidGlassSupported());
