import * as Sentry from '@sentry/electron/main';
import { app, ipcMain, session } from 'electron';
import installExtension, { REACT_DEVELOPER_TOOLS } from 'electron-devtools-installer';
import { DEEP_LINK_PROTOCOL, parseDeepLink } from './deep-link';
import { initLogger } from './utils/logger';
import { isLinux, isMacOS, isWindows } from './utils/platform';
import { sentryMainV10Baseline } from './utils/sentry-baseline';
import {
  isCrashDiagnosticsEnabled,
  onRendererSettingsChanged,
  setupStoreStorageHandlers,
} from './utils/store-storage';
import { isRunningUnderWine } from './utils/wine';
import { startPendingWineLaunchOptions } from './wine/bottle-steam';
import { startWinePrefixes } from './wine/prefixes';

// E2E: enable remote debugging for packaged apps.
// Electron 30+ ignores --remote-debugging-port CLI arg for packaged binaries,
// so we must call appendSwitch() programmatically before app.whenReady().
// Check both env var and CLI arg: env var is set by the test runner,
// CLI arg persists across app.relaunch() (which reuses process.argv).
const isE2E = process.env['LBK_E2E'] === '1' || process.argv.includes('--e2e');
if (isE2E) {
  app.commandLine.appendSwitch('remote-debugging-port', '19222');
}

// Integrations are only installed when init runs enabled, so this also decides
// whether the toggle can turn reporting back on without a restart
const sentryStartedEnabled = app.isPackaged && !isE2E && isCrashDiagnosticsEnabled();

// Before Sentry.init, so captureConsoleIntegration wraps the logger instead of being replaced by it
initLogger();

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  enabled: sentryStartedEnabled,
  release: __SENTRY_RELEASE__,
  tracesSampleRate: 1.0,
  // GlitchTip ignores streamed span items, so keep sending whole transactions
  traceLifecycle: 'static',
  ...sentryMainV10Baseline,
  integrations: [
    Sentry.captureConsoleIntegration({ levels: ['error'] }),
    Sentry.startupTracingIntegration(),
    Sentry.electronBreadcrumbsIntegration({ logs: true }),
    Sentry.electronNetIntegration({ logs: true }),
    Sentry.childProcessIntegration({ logs: true }),
  ],
});

const deepLink: { pending: string | null } = { pending: null };

function handleDeepLink(url: string) {
  console.log('[DeepLink] Received URL:', url);
  const parsed = parseDeepLink(url);
  if (parsed) {
    console.log('[DeepLink] Parsed:', parsed);
    const mainWindow = getMainWindow();
    if (mainWindow) {
      mainWindow.webContents.send('deep-link', parsed);
    } else {
      // Window not ready yet, save for later
      deepLink.pending = url;
    }
  }
}

// Steam Deck / Gaming Mode / Flatpak support
if (isLinux()) {
  app.commandLine.appendSwitch('disable-gpu-sandbox');
  app.commandLine.appendSwitch('no-sandbox');
  // Enable gamepad support
  app.commandLine.appendSwitch('enable-gamepad-extensions');

  // Enable hardware video decoding on Linux
  app.commandLine.appendSwitch('enable-features', 'VaapiVideoDecoder,VaapiVideoEncoder');
  app.commandLine.appendSwitch('ignore-gpu-blocklist');

  // Enable WebRTC and media features for video playback
  app.commandLine.appendSwitch('enable-accelerated-video-decode');

  // Prevent double keyboard input from GTK input method module.
  // When GTK_IM_MODULE is set (e.g. 'ibus', 'fcitx'), key events are processed
  // through two paths simultaneously (Wayland text-input + GTK IM module),
  // each producing a separate input event → every character appears twice.
  // This is a known issue with Electron AppImages on Steam Deck Gaming Mode.
  // See: https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher/issues/4250
  delete process.env.GTK_IM_MODULE;
  delete process.env.QT_IM_MODULE;

  // Check if running in Steam Deck Gaming Mode (Gamescope)
  const isGamingMode = !!process.env.GAMESCOPE_WAYLAND_DISPLAY;

  if (isGamingMode) {
    console.log('[Main] Detected Gaming Mode (Gamescope), applying optimizations');
    // Use disable-gpu-compositing instead of disable-gpu to allow video playback
    app.commandLine.appendSwitch('disable-gpu-compositing');
  }
}

// Under Wine (CrossOver on a Mac) the GPU process paints a black window; SwiftShader in-process is the set that renders
if (isRunningUnderWine()) {
  console.log('[Main] Detected Wine, using software rendering');
  app.commandLine.appendSwitch('use-gl', 'angle');
  app.commandLine.appendSwitch('use-angle', 'swiftshader');
  app.commandLine.appendSwitch('in-process-gpu');
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-gpu-sandbox');
}

import { startAchievements } from './achievements';
import { currentRolloutArm, flushAdEvents } from './ad-events';
import { appEvents } from './app-events';
import { checkForUpdates, setupAutoUpdater, stopUpdateCheck } from './auto-updater';
import { setupChangelogHandlers } from './changelog';
import { closeDatabase, initDatabase } from './db/database';
import { createGameCountersSubscription, syncGameCounters } from './db/game-counters';
import { createGamesBroadcastSubscription } from './db/games-realtime';
import {
  createStoreDiscountsSubscription,
  syncStoreDiscounts,
} from './db/store-discounts';
import { SupabaseRealtimeManager } from './db/supabase-realtime';
import {
  fetchAllGamesFromSupabase,
  fetchDeletedGamesFromSupabase,
  fetchTagNamesFromSupabase,
  fetchUpdatedGamesFromSupabase,
} from './db/supabase-sync-api';
import { SyncManager } from './db/sync-manager';
import { createWeeklyPicksSubscription, syncWeeklyPicks } from './db/weekly-picks';
import {
  startInstallationWatcher,
  stopInstallationWatcher,
} from './installation-watcher';
import { setupGameReviewsHandlers } from './ipc/game-reviews';
import { setupGamesHandlers } from './ipc/games';
import { setupInstallerHandlers } from './ipc/installer';
import { setupLikesHandlers } from './ipc/likes';
import { setupLinksHandlers } from './ipc/links';
import { setupPluginHostHandlers } from './ipc/plugin-host';
import { setupSnowmanHandlers } from './ipc/snowman';
import { setupTgNewsHandlers } from './ipc/tg-news';
import { setupTwitchStreamsHandlers } from './ipc/twitch-streams';
import { initTray, setupWindowControls } from './ipc/window-controls';
import { setupWineHandlers } from './ipc/wine';
import { startLanguage } from './language';
import { syncLikes } from './likes';
import { startMillenniumInstall } from './millennium-install';
import {
  calculatePlaytimeDeltas,
  recordPlaytimeAtSessionStart,
} from './playtime-tracker';
import { bootstrapCefDebugging } from './plugin-host/bridge-plugin-setup';
import { stopDeckyWatcher, watchDeckyPlugins } from './plugin-host/decky-watcher';
import { startResources } from './resources/start-resources';
import { createReviewEventsSubscription } from './review-events';
import {
  deleteStaleBridgeData,
  shutdownSteamBridgeServer,
} from './steam-bridge-server/bridge-server';
import { startSteamLbkPage } from './steam-lbk-page';
import { startSteamLibraryTranslations } from './steam-library-translations';
import { startPendingSteamActions } from './steam-pending-actions';
import { startSteamWatcher, stopSteamWatcher } from './steam-watcher';
import {
  startStoreLibraryWatcher,
  stopStoreLibraryWatcher,
} from './store-library-watcher';
import { setSyncStatus, setupSyncStatusHandlers } from './sync-status';
import { trackPlaytime, trackSessionEnd, trackSessionStart } from './tracking';
import { stopCaptchaWindow } from './turnstile/window';
import { startPendingEglLaunchArgs } from './utils/egl-windows-settings';
import { startSteamBridge } from './utils/steam-bridge-lifecycle';
import { createMainWindow, getMainWindow, markPageReady, showMainWindow } from './window';

// Global managers
const services: { realtime: SupabaseRealtimeManager | null } = { realtime: null };

// Single instance lock - prevent multiple instances of the app
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  // Catch unhandled errors in main process to prevent crashes
  process.on('uncaughtException', (error) => {
    console.error('[Main] Uncaught Exception:', error);
    Sentry.captureException(error);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[Main] Unhandled Rejection:', reason);
    Sentry.captureException(reason instanceof Error ? reason : new Error(String(reason)));
  });

  // Set app ID for Wayland/Flatpak icon matching
  // This must match the Flatpak app-id and .desktop file name
  app.setAppUserModelId('com.lbk.launcher');

  // Register protocol handler (for development, include the path to electron)
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(DEEP_LINK_PROTOCOL, process.execPath, [
        process.argv[1],
      ]);
    }
  } else {
    app.setAsDefaultProtocolClient(DEEP_LINK_PROTOCOL);
  }

  // macOS: Handle open-url event
  app.on('open-url', (event, url) => {
    event.preventDefault();
    handleDeepLink(url);
  });

  // Windows/Linux: Handle second-instance with deep link URL in argv
  app.on('second-instance', (_event, argv) => {
    // When someone tries to run a second instance, focus our window instead
    const mainWindow = getMainWindow();
    if (mainWindow) {
      if (!mainWindow.isVisible()) {
        mainWindow.show();
      }
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }

    // On Windows/Linux, the deep link URL is passed as the last argument
    if (isWindows() || isLinux()) {
      const deepLinkUrl = argv.find((arg) => arg.startsWith(`${DEEP_LINK_PROTOCOL}://`));
      if (deepLinkUrl) {
        handleDeepLink(deepLinkUrl);
      }
    }
  });

  // Setup all IPC handlers
  setupStoreStorageHandlers();
  void startLanguage();

  // `_isEnabled()` reads this option on every send, so the toggle takes effect mid-session
  onRendererSettingsChanged(() => {
    const client = Sentry.getClient();
    if (client) {
      client.getOptions().enabled = sentryStartedEnabled && isCrashDiagnosticsEnabled();
    }
  });
  setupWindowControls();
  setupGamesHandlers();
  setupInstallerHandlers();
  setupTgNewsHandlers();
  setupTwitchStreamsHandlers();
  setupLikesHandlers();
  setupLinksHandlers();
  setupGameReviewsHandlers();
  setupAutoUpdater();
  setupChangelogHandlers();
  setupPluginHostHandlers();
  setupWineHandlers();
  setupSnowmanHandlers();

  setupSyncStatusHandlers();
  startResources();

  // Flush a deep link buffered before the renderer's listener was registered.
  ipcMain.on('renderer-ready', () => {
    markPageReady();
    if (deepLink.pending) {
      handleDeepLink(deepLink.pending);
      deepLink.pending = null;
    }
  });

  // App lifecycle
  app.whenReady().then(async () => {
    try {
      deleteStaleBridgeData();
    } catch (error) {
      console.warn('[Main] Stale bridge.json cleanup failed:', error);
    }

    if (isWindows() || isLinux()) {
      const deepLinkUrl = process.argv.find((arg) =>
        arg.startsWith(`${DEEP_LINK_PROTOCOL}://`)
      );
      if (deepLinkUrl) {
        deepLink.pending = deepLinkUrl;
      }
    }

    // Install React DevTools in development
    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
      try {
        const name = await installExtension(REACT_DEVELOPER_TOOLS);
        console.log(`[DevTools] Installed: ${name}`);
      } catch (err) {
        console.error('[DevTools] Failed to install extension:', err);
      }
    }

    // Initialize the local database
    console.log('[Main] Initializing local database...');
    initDatabase();

    // Fix YouTube error 153 by setting Referer header for YouTube requests
    session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
      if (
        details.url.includes('youtube.com') ||
        details.url.includes('youtube-nocookie.com')
      ) {
        details.requestHeaders['Referer'] = 'https://lbklauncher.com/';
      }
      callback({ requestHeaders: details.requestHeaders });
    });

    // Create the window BEFORE syncing, so the loader shows
    await createMainWindow();
    initTray();

    // Start sync with retry and an overall timeout
    console.log('[Main] Starting sync with Supabase...');
    const syncManager = SyncManager.getInstance();

    try {
      setSyncStatus('syncing');
      await syncManager.sync(
        fetchAllGamesFromSupabase,
        fetchUpdatedGamesFromSupabase,
        fetchDeletedGamesFromSupabase
      );

      try {
        await syncManager.syncTagNames(fetchTagNamesFromSupabase);
      } catch (error) {
        console.error('[Main] Tag names sync failed:', error);
      }
      console.log('[Main] Initial sync completed');
      setSyncStatus('ready');
    } catch (error) {
      const code = (error as { code?: string }).code;
      const hint: Record<string, string> = {
        ETIMEDOUT: 'Slow or unstable connection — data transfer timed out',
        ECONNRESET: 'Connection dropped — unstable network',
        ECONNREFUSED: 'Server unreachable — check firewall or proxy',
        ENOTFOUND: 'DNS resolution failed — check internet connection',
      };
      console.error(
        `[Main] Sync failed${code ? ` (${code})` : ''}:`,
        (code && hint[code]) || error
      );
      setSyncStatus('error');
    }

    console.log('[Main] Setting up realtime subscription...');
    const realtimeManager = new SupabaseRealtimeManager();
    services.realtime = realtimeManager;
    const gamesChannel = createGamesBroadcastSubscription(
      (game) => {
        // Update the local DB via SyncManager
        syncManager.handleRealtimeUpdate(game);
      },
      (gameId) => {
        // Delete from the local DB via SyncManager
        syncManager.handleRealtimeDelete(gameId).catch((err) => {
          console.error('[Main] Realtime delete failed:', err);
        });
      }
    );
    realtimeManager.subscribe([
      gamesChannel,
      createReviewEventsSubscription(),
      createGameCountersSubscription(),
      createStoreDiscountsSubscription(),
      createWeeklyPicksSubscription(),
    ]);

    void syncGameCounters();
    void syncStoreDiscounts();
    void syncWeeklyPicks();
    syncLikes().catch((err) => {
      console.error('[Main] Likes sync failed:', err);
    });

    checkForUpdates();

    // Track session start (after sync is complete)
    const appVersion = app.getVersion();
    trackSessionStart(appVersion).catch((err) => {
      console.error('[Main] Failed to track session start:', err);
    });

    // Record playtime at session start (for delta calculation on exit)
    // Also recovers and sends data from previous crashed sessions
    recordPlaytimeAtSessionStart()
      .then(async (recoveredDeltas) => {
        // Send recovered playtime from previous crashed/force-quit session
        if (recoveredDeltas.length > 0) {
          console.log(
            `[Main] Sending recovered playtime for ${recoveredDeltas.length} games from previous session`
          );
          await trackPlaytime(recoveredDeltas);
        }
      })
      .catch((err) => {
        console.error('[Main] Failed to record playtime at start:', err);
      });

    setImmediate(() => {
      startSteamWatcher();
      startStoreLibraryWatcher();
      startInstallationWatcher(() => {
        syncManager.processPendingDeletions().catch((err) => {
          console.error('[Main] Failed to process pending deletions:', err);
        });
      });
      appEvents.on('workshop-installs-changed', () => {
        syncManager.processPendingDeletions().catch((err) => {
          console.error('[Main] Failed to process pending deletions:', err);
        });
      });
      startSteamBridge();
      startPendingSteamActions();
      startPendingEglLaunchArgs();
      startPendingWineLaunchOptions();
      startWinePrefixes().catch((err) => {
        console.error('[Main] Wine prefix scan failed:', err);
      });
      bootstrapCefDebugging().catch((err) => {
        console.error('[Main] CEF bootstrap failed:', err);
      });
      startAchievements();
      startSteamLibraryTranslations();
      startSteamLbkPage();
      startMillenniumInstall();
      if (isLinux()) {
        watchDeckyPlugins();
      }
    });

    app.on('activate', showMainWindow);
  });

  // Track session end and playtime before quit
  // Use will-quit with preventDefault to ensure async operations complete
  // skipTracking is set by clear-cache/clear-all-data to avoid delaying relaunch
  const quit = { isQuitting: false, skipTracking: false };

  // macOS keeps the app alive after its last window closes, so services stop only on a real quit.
  const stopBackgroundServices = () => {
    stopUpdateCheck();
    stopSteamWatcher();
    stopDeckyWatcher();
    stopStoreLibraryWatcher();
    stopInstallationWatcher();
    services.realtime?.unsubscribe();
    closeDatabase();
  };

  ipcMain.on('skip-quit-tracking', () => {
    quit.skipTracking = true;
  });

  // Deletes bridge.json so the Millennium plugin stops dialing a dead port.
  app.on('before-quit', () => {
    shutdownSteamBridgeServer().catch((err) => {
      console.warn('[Main] Steam bridge server stop failed:', err);
    });
    stopCaptchaWindow();
  });

  app.on('will-quit', (event) => {
    if (quit.isQuitting || quit.skipTracking) {
      return; // Already processing or skipped by clear-cache
    }

    event.preventDefault();
    quit.isQuitting = true;

    console.log('[Main] App quitting, sending tracking data...');

    // Run async operations and then quit
    (async () => {
      try {
        // Calculate playtime changes during this session
        const playtimeDeltas = await calculatePlaytimeDeltas();
        if (playtimeDeltas.length > 0) {
          console.log(`[Main] Sending playtime for ${playtimeDeltas.length} games`);
          await trackPlaytime(playtimeDeltas);
        }
      } catch (err) {
        console.error('[Main] Failed to track playtime:', err);
      }

      try {
        await flushAdEvents();
        await trackSessionEnd(currentRolloutArm());
      } catch (err) {
        console.error('[Main] Failed to track session end:', err);
      }

      console.log('[Main] Tracking complete, quitting app');
      stopBackgroundServices();
      // Without real awaits this runs inside the will-quit emit, where Electron ignores a second quit.
      setImmediate(() => app.quit());
    })();
  });

  app.on('window-all-closed', () => {
    if (!isMacOS()) {
      app.quit();
    }
  });
}
