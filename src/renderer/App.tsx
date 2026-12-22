import mixpanel from 'mixpanel-browser';
import { useEffect, useState } from 'react';
import { Route } from 'react-router-dom';
import { Router } from '../lib/electron-router-dom';
import { MainLayout } from './components/Layout/MainLayout';
import { useGamepadModeSwitch } from './hooks/useGamepadModeSwitch';
import { useRealtimeGames } from './hooks/useRealtimeGames';
import { useSteamRestartPrompt } from './hooks/useSteamRestartPrompt';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { NewsPage } from './pages/NewsPage';
import { RatingsPage } from './pages/RatingsPage';
import { SitePage } from './pages/SitePage';
import { TranslationRequestsPage } from './pages/TranslationRequestsPage';
import { useSettingsStore } from './store/useSettingsStore';
import { useStore } from './store/useStore';
import { trackEvent } from './utils/analytics';

const isE2E = window.electronAPI?.isE2E?.() ?? false;

let isMixpanelInitialized = false;

if (!isE2E) {
  try {
    const mpToken = import.meta.env.DEV
      ? import.meta.env.VITE_MIXPANEL_TOKEN_DEV
      : import.meta.env.VITE_MIXPANEL_TOKEN_PROD;
    if (mpToken) {
      mixpanel.init(mpToken, {
        // Disable geolocation tracking for privacy reasons
        ip: false,
        property_blacklist: ['$current_url'],
        debug: import.meta.env.DEV,
        api_host: import.meta.env.DEV ? 'https://api-eu.mixpanel.com' : undefined,
      });
      isMixpanelInitialized = true;
    }
  } catch (err) {
    console.error('[Analytics] mixpanel.init failed', err);
  }
}

// Register launcher version and id as super properties so they get attached to all events automatically
// register() throws on an uninitialized mixpanel instance (E2E, missing token)
(async () => {
  if (!isMixpanelInitialized) {
    return;
  }
  try {
    const version = await window.electronAPI?.getVersion?.();
    const machineId = await window.electronAPI?.getMachineId?.();
    if (version) {
      mixpanel.register({ 'Launcher Version': version });
      mixpanel.register({ 'Machine ID': machineId });
    }
  } catch (err) {
    console.error('[Analytics] mixpanel.register failed', err);
  }
})();

// Mirror the Settings toggle into the SDK: opting out also stops Mixpanel's own
// persistence and queued events, not just our trackEvent() guard.
if (isMixpanelInitialized) {
  const applyOptState = (enabled: boolean) => {
    try {
      if (enabled) {
        mixpanel.opt_in_tracking();
      } else {
        mixpanel.opt_out_tracking();
      }
    } catch (err) {
      console.error('[Analytics] mixpanel opt state failed', err);
    }
  };

  applyOptState(useSettingsStore.getState().productAnalyticsEnabled);
  useSettingsStore.subscribe((state, prev) => {
    if (state.productAnalyticsEnabled !== prev.productAnalyticsEnabled) {
      applyOptState(state.productAnalyticsEnabled);
    }
  });
}

export function App() {
  const setSyncStatus = useStore((s) => s.setSyncStatus);
  const { liquidGlassEnabled } = useSettingsStore();
  const [online, setOnline] = useState(navigator.onLine);
  const [liquidGlassSupported, setLiquidGlassSupported] = useState(false);
  const setLoaderVisible = useStore((s) => s.setLoaderVisible);

  // Subscribe to real-time game updates
  useRealtimeGames();

  // Listen for sync status from main process
  useEffect(() => {
    let rafId = 0;
    let hideStarted = false;
    const loaderStartTime = performance.now();
    const MIN_LOADER_DISPLAY_MS = 1000; // Minimum time to show loader for animations
    const STABLE_FRAMES = 20;
    // 45ms covers 24-120Hz: at 30Hz (Low Power Mode) a frame is ~33ms, at 40Hz
    // (Steam Deck) ~25ms — with a smaller budget the streak never accumulated and
    // the loader always hung around for the full MAX_WAIT_AFTER_READY_MS
    const FRAME_BUDGET_MS = 45;
    const MAX_WAIT_AFTER_READY_MS = 8000;

    const hideLoaderWhenStable = () => {
      if (hideStarted) {
        return;
      }
      hideStarted = true;

      const readyAt = performance.now();
      let lastFrame = readyAt;
      let stableStreak = 0;

      const tick = (now: number) => {
        stableStreak = now - lastFrame <= FRAME_BUDGET_MS ? stableStreak + 1 : 0;
        lastFrame = now;

        const minShown = now - loaderStartTime >= MIN_LOADER_DISPLAY_MS;
        const timedOut = now - readyAt >= MAX_WAIT_AFTER_READY_MS;

        if ((stableStreak >= STABLE_FRAMES && minShown) || timedOut) {
          setLoaderVisible(false);
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    if (!window.electronAPI?.getSyncStatus) {
      // No electron API - probably in browser, show app after minimum time
      hideLoaderWhenStable();
      return;
    }

    // Get current sync status immediately
    window.electronAPI.getSyncStatus().then((status) => {
      console.log('[App] Initial sync status:', status);
      setSyncStatus(status);
      if (status === 'ready' || status === 'error') {
        hideLoaderWhenStable();
      }
    });

    // Also listen for future status changes
    const unsubscribe = window.electronAPI.onSyncStatus((status) => {
      console.log('[App] Sync status changed:', status);
      setSyncStatus(status);
      if (status === 'ready' || status === 'error') {
        hideLoaderWhenStable();
      }
    });

    return () => {
      unsubscribe();
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [setSyncStatus, setLoaderVisible]);

  // Track the app's first launch
  useEffect(() => {
    if (!window.storeStorage) {
      return;
    }

    const hasLaunchedBefore = window.storeStorage.getItem('has-launched-before');
    if (!hasLaunchedBefore) {
      window.storeStorage.setItem('has-launched-before', 'true');
      trackEvent('First App Open');
    }
  }, []);

  useGamepadModeSwitch();

  // Apply liquid glass effect
  useEffect(() => {
    const checkAndApplyLiquidGlass = async () => {
      if (window.liquidGlassAPI) {
        const isSupported = await window.liquidGlassAPI.isSupported();
        setLiquidGlassSupported(isSupported);
        console.log('[LiquidGlass] Support check:', { isSupported, liquidGlassEnabled });
        if (isSupported && liquidGlassEnabled) {
          console.log('[LiquidGlass] Adding liquid-glass-enabled class to body');
          document.body.classList.add('liquid-glass-enabled');
        } else {
          console.log('[LiquidGlass] Removing liquid-glass-enabled class from body');
          document.body.classList.remove('liquid-glass-enabled');
        }
      } else {
        console.warn('[LiquidGlass] liquidGlassAPI not available');
      }
    };

    checkAndApplyLiquidGlass();
  }, [liquidGlassEnabled]);

  // Listen for changes to installed translations
  // This listener is needed for all changes: install, uninstall, external changes
  useEffect(() => {
    if (!window.electronAPI?.onInstalledGamesChanged) {
      return;
    }

    const handleInstalledGamesChanged = () => {
      console.log('[App] Installed games changed, reloading from system');
      // Use getState() to avoid dependency on the function reference
      useStore.getState().loadInstalledGamesFromSystem();
    };

    const unsubscribe = window.electronAPI.onInstalledGamesChanged(
      handleInstalledGamesChanged
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubProgress = window.electronAPI?.onDownloadProgress?.((gameId, progress) => {
      useStore.getState().setInstallationProgress(gameId, {
        progress: progress.percent,
        downloadProgress: progress,
      });
    });
    const unsubStatus = window.electronAPI?.onInstallationStatus?.((gameId, status) => {
      useStore.getState().setInstallationProgress(gameId, {
        statusMessage: status.message,
        statusKey: null,
        statusTone: status.tone ?? null,
        ...(status.phase !== 'download' && {
          downloadProgress: null,
          progress: status.progress ?? 0,
        }),
      });
    });
    return () => {
      unsubProgress?.();
      unsubStatus?.();
    };
  }, []);

  // Check installed translations for new versions on a realtime game update
  useEffect(() => {
    if (!window.electronAPI?.onGameUpdated) {
      return;
    }

    const unsubscribe = window.electronAPI.onGameUpdated((game) => {
      useStore.getState().checkInstalledVersionUpdates([game]);
    });
    return unsubscribe;
  }, []);

  // [DEV ONLY] Listen for test games changes and broadcast to components
  useEffect(() => {
    if (!window.electronAPI?.onTestGamesChanged) {
      return;
    }

    const handleTestGamesChanged = () => {
      window.dispatchEvent(new Event('test-games-updated'));
    };

    const unsubscribe = window.electronAPI.onTestGamesChanged(handleTestGamesChanged);
    return unsubscribe;
  }, []);

  useSteamRestartPrompt();

  const handleOnlineEvent = () => {
    setOnline(true);
    console.log('[App] Internet connection restored');
  };

  const handleOfflineEvent = () => {
    setOnline(false);
    console.log('[App] Internet connection lost');
  };

  useEffect(() => {
    window.addEventListener('online', handleOnlineEvent);
    window.addEventListener('offline', handleOfflineEvent);

    return () => {
      window.removeEventListener('online', handleOnlineEvent);
      window.removeEventListener('offline', handleOfflineEvent);
    };
  }, []);

  // Listen for maximize state changes to remove border-radius
  useEffect(
    () =>
      window.windowControls?.onMaximizedChange((isMaximized) => {
        document.documentElement.classList.toggle('maximized', isMaximized);
      }),
    []
  );

  return (
    <Router
      main={
        <Route
          path="/"
          element={
            <MainLayout
              online={online}
              version={window.electronAPI?.getVersion?.() || ''}
              liquidGlassSupported={liquidGlassSupported}
            />
          }
        >
          <Route index element={<HomePage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/ratings" element={<RatingsPage />} />
          <Route path="/requests" element={<TranslationRequestsPage />} />
          <Route path="/site/:page" element={<SitePage />} />
          <Route path="/game/:gameId" element={<GamePage />} />
        </Route>
      }
    />
  );
}
