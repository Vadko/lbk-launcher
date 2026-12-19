import { G } from '@mobily/ts-belt';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/shared/errors';
import { t } from '@/shared/i18n/i18n';
import type { SteamArtworkChangeResult } from '@/shared/installer-api-types';
import type {
  ConflictingTranslation,
  DownloadProgress,
  Game,
  GamePath,
  InstallationInfo,
  InstallationStatusTone,
  InstallOptions,
  InstallResult,
  Platform,
} from '../../shared/types';
import { useAuthorPromptStore } from '../store/useAuthorPromptStore';
import { useConfirmStore } from '../store/useConfirmStore';
import { useModalStore } from '../store/useModalStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useStore } from '../store/useStore';
import { useSubscriptionsStore } from '../store/useSubscriptionsStore';
import { trackEvent } from '../utils/analytics';
import { isTranslationInstallable } from '../utils/gameStatus';
import type { InstallComponentChanges } from '../utils/installOptions';
import {
  type InstallSuccessInput,
  installSuccessActions,
  installSuccessMessage,
  needsBridgeStatus,
  restartSteamAfterInstall,
} from '../utils/installSuccess';
import { openOfferTarget } from '../utils/openOfferTarget';
import { type ActionPhase, useActionPhase } from './useActionPhase';
import { useIsWorkshopChangePending } from './useInstalledTranslations';

// What started the install: a resume and a network retry go on with the .part file of the earlier run
type InstallStart = 'player' | 'network-retry' | 'resume';

const START_STATUS = {
  player: null,
  'network-retry': 'installNetwork.resuming',
  resume: 'download.resuming',
} as const satisfies Record<InstallStart, string | null>;

interface UseInstallationParams {
  selectedGame: Game | null;
  isUpdateAvailable: boolean;
  installationInfo: InstallationInfo | undefined;
  isOnline: boolean;
  isCheckingInstallation: boolean;
}

interface UseInstallationResult {
  isInstalling: boolean;
  isUninstalling: boolean;
  isWorkshopChangePending: boolean;
  isPaused: boolean;
  isWaitingForNetwork: boolean;
  installProgress: number;
  downloadProgress: DownloadProgress | null;
  statusMessage: string | null;
  statusTone: InstallationStatusTone | null;
  handleInstall: (customGamePath?: string) => Promise<void>;
  handleInstallOptionsConfirm: (
    installOptions: InstallOptions,
    removeOptions: InstallComponentChanges
  ) => Promise<void>;
  handleUninstall: () => Promise<void>;
  handleRerunInstaller: () => Promise<void>;
  handlePauseDownload: () => Promise<void>;
  handleResumeDownload: () => Promise<void>;
  handleCancelDownload: () => Promise<void>;
  getInstallButtonText: () => string;
  installPhase: ActionPhase;
  rerunPhase: ActionPhase;
  showInstallOptions: boolean;
  closeInstallOptions: () => void;
  pendingInstallPath: string | undefined;
  availablePlatforms: GamePath[];
  steamArtworkApplied: boolean;
}

export function useInstallation({
  selectedGame,
  isUpdateAvailable,
  installationInfo,
  isOnline,
  isCheckingInstallation,
}: UseInstallationParams): UseInstallationResult {
  const { setInstallationProgress, clearInstallationProgress, checkInstallationStatus } =
    useStore();

  const { showModal } = useModalStore();
  const { showConfirm } = useConfirmStore();
  const { createBackupBeforeInstall, steamCustomArtworkEnabled } = useSettingsStore();

  const [showInstallOptions, setShowInstallOptions] = useState(false);
  const [pendingInstallPath, setPendingInstallPath] = useState<string | undefined>();
  const [pendingInstallOptions, setPendingInstallOptions] = useState<
    InstallOptions | undefined
  >();
  const [availablePlatforms, setAvailablePlatforms] = useState<GamePath[]>([]);
  const [steamArtworkApplied, setSteamArtworkApplied] = useState(false);
  const {
    phase: installPhase,
    isPending: isInstallPrecheckPending,
    run: runInstallPrecheck,
    reset: resetInstallPrecheck,
  } = useActionPhase();
  const {
    phase: rerunPhase,
    isPending: isRerunPending,
    run: runRerunInstaller,
    reset: resetRerun,
  } = useActionPhase();
  const installFlowRef = useRef(false);

  const closeInstallOptions = () => {
    setShowInstallOptions(false);
    resetInstallPrecheck();
  };

  useEffect(() => {
    installFlowRef.current = false;
    resetInstallPrecheck();
    resetRerun();
  }, [selectedGame?.id, resetInstallPrecheck, resetRerun]);

  const isWorkshopChangePending = useIsWorkshopChangePending(selectedGame?.id);

  const gameProgress = useStore((state) =>
    selectedGame ? state.getInstallationProgress(selectedGame.id) : undefined
  );
  const isInstalling = gameProgress?.isInstalling || false;
  const isUninstalling = gameProgress?.isUninstalling || false;
  const isPaused = gameProgress?.isPaused || false;
  const isWaitingForNetwork = gameProgress?.isWaitingForNetwork || false;
  const installProgress = gameProgress?.progress || 0;
  const downloadProgress = gameProgress?.downloadProgress || null;
  const statusKey = gameProgress?.statusKey ?? null;
  const statusMessage = statusKey ? t(statusKey) : gameProgress?.statusMessage || null;
  const statusTone = gameProgress?.statusTone || null;
  // In the store, so a retry still runs after the page remounts or the player comes back to it
  const networkRetry = gameProgress?.networkRetry ?? null;

  const isPlanned = selectedGame?.status === 'planned';
  const isTechImprovement = selectedGame?.status === 'tech-improvement';

  const performInstallation = useCallback(
    (
      customGamePath?: string,
      options?: InstallOptions,
      start: InstallStart = 'player'
    ) => {
      async function run(
        customGamePath?: string,
        options?: InstallOptions,
        start: InstallStart = 'player'
      ): Promise<void> {
        if (!selectedGame) {
          return;
        }

        const platform =
          options?.platform || (selectedGame.platforms[0] as Platform) || 'steam';
        const effectiveOptions: InstallOptions = options ??
          pendingInstallOptions ?? {
            createBackup: createBackupBeforeInstall,
            installText: true,
            installVoice: false,
            installAchievements: false,
            installSteamArtwork: steamCustomArtworkEnabled,
            platform,
          };

        if (options) {
          setPendingInstallOptions(options);
        }

        // For emulator, always require manual folder selection
        if (platform === 'emulator' && !customGamePath) {
          showConfirm({
            title: t('installEmulator.title'),
            message: t('installEmulator.message'),
            confirmText: t('common.selectFolder'),
            cancelText: t('common.cancel'),
            onConfirm: async () => {
              const selectedFolder = await window.electronAPI.selectGameFolder();
              if (selectedFolder) {
                void run(selectedFolder, effectiveOptions);
              }
            },
          });
          return;
        }

        try {
          setInstallationProgress(selectedGame.id, {
            isInstalling: true,
            progress: 0,
            downloadProgress: null,
            statusMessage: null,
            statusKey: START_STATUS[start],
          });

          // The paused run already tracked this start
          if (start !== 'resume') {
            trackEvent('Actions', {
              'Game Id': selectedGame.id,
              'Game Name': selectedGame.name,
              'Install Text': effectiveOptions.installText,
              'Install Voice': effectiveOptions.installVoice,
              'Install Achievements': effectiveOptions.installAchievements,
              Team: selectedGame.team || 'Unknown',
              Type: 'install',
            });
          }

          const result: InstallResult = await window.electronAPI.installTranslation(
            selectedGame,
            effectiveOptions,
            customGamePath
          );

          // Handle pause - not an error, just stop without clearing progress
          if (result.paused) {
            // Don't clear progress - keep the paused state visible
            return;
          }

          if (!result.success && result.error) {
            // The player cancelled: the progress is already cleared, and the abort is no error to them
            if (!useStore.getState().installationProgress.has(selectedGame.id)) {
              return;
            }
            if (result.error.needsManualSelection) {
              showConfirm({
                title: t('installGameNotFound.title'),
                message: t('installGameNotFound.message', {
                  error: result.error.message,
                }),
                confirmText: t('common.selectFolder'),
                cancelText: t('common.cancel'),
                onConfirm: async () => {
                  const selectedFolder = await window.electronAPI.selectGameFolder();
                  if (selectedFolder) {
                    void run(selectedFolder, effectiveOptions);
                  }
                },
              });
            } else if (result.error.isRateLimit) {
              showModal({
                title: t('install.rateLimitTitle'),
                message: result.error.message,
                type: 'info',
              });
            } else if (result.error.isNetworkError) {
              // Check if this was already an auto-retry — show modal for manual retry
              const retried = useStore.getState().getInstallationProgress(selectedGame.id)
                ?.networkRetry?.autoRetried;
              if (retried) {
                showModal({
                  title: t('installNetwork.interruptedTitle'),
                  message: t('installNetwork.interruptedMessage'),
                  type: 'error',
                  actions: [
                    {
                      label: t('installNetwork.retry'),
                      onClick: () => {
                        void run(customGamePath, effectiveOptions);
                      },
                      variant: 'primary',
                    },
                  ],
                });
                clearInstallationProgress(selectedGame.id);
              } else {
                // First network failure — wait for reconnection and auto-retry
                setInstallationProgress(selectedGame.id, {
                  isInstalling: true,
                  isWaitingForNetwork: true,
                  downloadProgress: null,
                  statusKey: 'installNetwork.waiting',
                  statusTone: 'waiting',
                  networkRetry: {
                    customGamePath,
                    options: effectiveOptions,
                    autoRetried: false,
                  },
                });
              }
              return;
            } else {
              showModal({
                title: t('common.installError'),
                message: result.error.message,
                type: 'error',
              });
            }
            clearInstallationProgress(selectedGame.id);
            return;
          }

          setInstallationProgress(selectedGame.id, { networkRetry: null });

          setPendingInstallOptions(undefined);
          useStore.getState().clearGameUpdate(selectedGame.id);
          // Now that this version is installed, re-arm notifications for future updates
          useSubscriptionsStore.getState().clearNotifiedVersion(selectedGame.id);

          // Track installation event
          if (isUpdateAvailable) {
            trackEvent('Actions', {
              'Game Id': selectedGame.id,
              'Game Name': selectedGame.name,
              Team: selectedGame.team || 'Unknown',
              'Install Text': effectiveOptions.installText,
              'Install Voice': effectiveOptions.installVoice,
              'Install Achievements': effectiveOptions.installAchievements,
              Type: 'updated',
            });
          } else {
            trackEvent('Actions', {
              'Game Id': selectedGame.id,
              'Game Name': selectedGame.name,
              Team: selectedGame.team || 'Unknown',
              'Install Text': effectiveOptions.installText,
              'Install Voice': effectiveOptions.installVoice,
              'Install Achievements': effectiveOptions.installAchievements,
              Type: 'installed',
            });
          }

          const launchOptionsQueued = result.launchOptionsQueued === true;
          const delivery = effectiveOptions.installAchievements
            ? result.achievementsDelivery
            : undefined;
          const settings = useSettingsStore.getState();
          const successInput: InstallSuccessInput = {
            launchOptionsQueued,
            launchOptionsError: result.launchOptionsError,
            eglLaunchOptionsNotes: result.eglLaunchOptionsNotes,
            delivery,
            status: needsBridgeStatus({ delivery, launchOptionsQueued })
              ? await window.electronAPI.getSteamBridgeStatus().catch(() => null)
              : null,
            declined: {
              millennium: settings.millenniumOfferDeclined,
              decky: settings.deckyPluginOfferDeclined,
            },
          };
          const message = installSuccessMessage(
            isUpdateAvailable
              ? t('installSuccess.updatedMessage', {
                  name: selectedGame.name,
                  version: String(selectedGame.version),
                })
              : t('installSuccess.installedMessage', { name: selectedGame.name }),
            successInput
          );
          const actions = installSuccessActions(successInput, {
            restart: () => restartSteamAfterInstall(selectedGame, launchOptionsQueued),
            open: (target) => openOfferTarget(target, 'offer'),
          });

          showModal({
            title: isUpdateAvailable
              ? t('installSuccess.updatedTitle')
              : t('installSuccess.installedTitle'),
            message,
            type: 'success',
            actions,
          });

          // The page offers to follow the team after a first install, not an update
          if (!isUpdateAvailable) {
            useAuthorPromptStore.getState().offer(selectedGame);
          }

          clearInstallationProgress(selectedGame.id);
          // Re-reconcile version state now the in-progress guard is cleared: catches a
          // newer version that was published mid-install (and thus skipped by the guard),
          // independent of installed-games-changed watcher timing.
          void useStore.getState().loadInstalledGamesFromSystem();
        } catch (error) {
          console.error('Installation error:', error);
          showModal({
            title: t('common.installError'),
            message: error instanceof Error ? error.message : t('common.unknownError'),
            type: 'error',
          });
          clearInstallationProgress(selectedGame.id);
        }
      }

      return run(customGamePath, options, start);
    },
    [
      selectedGame,
      isUpdateAvailable,
      createBackupBeforeInstall,
      steamCustomArtworkEnabled,
      pendingInstallOptions,
      setInstallationProgress,
      clearInstallationProgress,
      showModal,
      showConfirm,
    ]
  );

  // Auto-retry download when network is restored (or immediately if still online)
  useEffect(() => {
    if (!isOnline || !isWaitingForNetwork || !networkRetry || !selectedGame) {
      return;
    }

    // Small delay to let the network stabilize
    const timer = setTimeout(() => {
      console.log('[useInstallation] Auto-retrying download for:', selectedGame.id);
      setInstallationProgress(selectedGame.id, {
        isWaitingForNetwork: false,
        networkRetry: { ...networkRetry, autoRetried: true },
      });
      void performInstallation(
        networkRetry.customGamePath,
        networkRetry.options,
        'network-retry'
      );
    }, 2000);

    return () => clearTimeout(timer);
  }, [
    isOnline,
    isWaitingForNetwork,
    networkRetry,
    selectedGame,
    performInstallation,
    setInstallationProgress,
  ]);

  const handleConflictingTranslation = async (
    conflict: ConflictingTranslation
  ): Promise<boolean> =>
    new Promise((resolve) => {
      const teamInfo = conflict.team ? ` (${conflict.team})` : '';
      showConfirm({
        title: t('installConflict.title'),
        message: t('installConflict.message', {
          name: conflict.gameName,
          team: teamInfo,
          version: conflict.version,
        }),
        confirmText: t('installConflict.confirm'),
        cancelText: t('common.cancel'),
        onConfirm: async () => {
          try {
            // Get conflicting game info
            const [conflictingGame] = await window.electronAPI.fetchGamesByIds([
              conflict.gameId,
            ]);

            if (!conflictingGame) {
              showModal({
                title: t('common.error'),
                message: t('installConflict.infoNotFound'),
                type: 'error',
              });
              resolve(false);
              return;
            }

            // Uninstall conflicting translation
            const result = await window.electronAPI.uninstallTranslation(conflictingGame);

            if (!result.success) {
              showModal({
                title: t('common.uninstallError'),
                message: result.error?.message || t('installConflict.removeFailed'),
                type: 'error',
              });
              resolve(false);
              return;
            }

            // Track removal of conflicting translation
            trackEvent('Actions', {
              'Game Id': conflict.gameId,
              'Game Name': conflict.gameName,
              Team: conflict.team || 'Unknown',
              Type: 'delete',
            });

            // Refresh installed translations cache
            await useStore.getState().loadInstalledGamesFromSystem();

            resolve(true);
          } catch (error) {
            console.error('Error removing conflicting translation:', error);
            showModal({
              title: t('common.error'),
              message:
                error instanceof Error
                  ? error.message
                  : t('installConflict.removeFailed'),
              type: 'error',
            });
            resolve(false);
          }
        },
        onCancel: () => {
          resolve(false);
        },
      });
    });

  const handleInstall = async (customGamePath?: string) => {
    if (
      !selectedGame ||
      isInstalling ||
      isCheckingInstallation ||
      isInstallPrecheckPending ||
      installFlowRef.current
    ) {
      return;
    }

    if (!isTranslationInstallable(selectedGame.status)) {
      return;
    }

    if (!isOnline) {
      showModal({
        title: t('installNetwork.offlineTitle'),
        message: t('installNetwork.offlineMessage'),
        type: 'error',
      });
      return;
    }

    if (!window.electronAPI) {
      showModal({
        title: t('installUnavailable.title'),
        message: t('installUnavailable.message'),
        type: 'error',
      });
      return;
    }

    installFlowRef.current = true;
    const precheck = async () => {
      try {
        const conflict = await runInstallPrecheck(
          () => window.electronAPI.getConflictingTranslation(selectedGame),
          { holdPending: true }
        );
        if (conflict) {
          resetInstallPrecheck();
          if (!(await handleConflictingTranslation(conflict))) {
            return;
          }
        }
        await runInstallPrecheck(
          async () => {
            const appId = selectedGame.steam_app_id;
            const [platforms, artworkApplied] = await Promise.all([
              window.electronAPI.detectGamePlatforms(selectedGame),
              appId ? window.electronAPI.isSteamArtworkApplied(appId) : false,
            ]);
            setAvailablePlatforms(platforms);
            setSteamArtworkApplied(artworkApplied);
          },
          { holdPending: true }
        );
        setPendingInstallPath(customGamePath);
        setShowInstallOptions(true);
      } catch (error) {
        console.error('[useInstallation] Install pre-check failed:', error);
      }
    };
    await precheck().finally(() => {
      installFlowRef.current = false;
    });
  };

  const handleInstallOptionsConfirm = async (
    installOptions: InstallOptions,
    removeOptions: InstallComponentChanges
  ) => {
    if (!selectedGame) {
      return;
    }

    // First, remove components if requested
    if (removeOptions.removeVoice || removeOptions.removeAchievements) {
      try {
        setInstallationProgress(selectedGame.id, {
          isInstalling: true,
          statusKey: 'installComponents.removing',
        });

        const result = await window.electronAPI.removeComponents(
          selectedGame,
          {
            voice: removeOptions.removeVoice,
            achievements: removeOptions.removeAchievements,
          },
          installOptions.componentChoices
        );

        if (!result.success) {
          showModal({
            title: t('common.uninstallError'),
            message: result.error?.message || t('installComponents.removeFailed'),
            type: 'error',
          });
          clearInstallationProgress(selectedGame.id);
          return;
        }

        await checkInstallationStatus(selectedGame.id, selectedGame);
      } catch (error) {
        console.error('Error removing components:', error);
        showModal({
          title: t('common.uninstallError'),
          message: error instanceof Error ? error.message : t('common.unknownError'),
          type: 'error',
        });
        clearInstallationProgress(selectedGame.id);
        return;
      }
    }

    // If only removing components (no new downloads needed), we're done
    const needsDownload =
      !installationInfo ||
      installOptions.installText ||
      (installOptions.installVoice && !installationInfo?.components?.voice?.installed) ||
      (installOptions.installAchievements &&
        !installationInfo?.components?.achievements?.installed);

    let artwork: SteamArtworkChangeResult | null = null;
    // Set only when nothing else is installed: an install applies the artwork choice itself.
    if (!needsDownload && removeOptions.updateSteamArtwork) {
      setInstallationProgress(selectedGame.id, {
        isInstalling: true,
        statusKey: installOptions.installSteamArtwork
          ? 'installSteamIntegration.artwork'
          : 'installSteamIntegration.artworkRevert',
      });
      artwork = await window.electronAPI
        .setSteamArtwork(selectedGame, installOptions.installSteamArtwork)
        .catch((error: unknown) => ({
          success: false as const,
          error: errorMessage(error),
        }));
    }

    const removed = removeOptions.removeVoice || removeOptions.removeAchievements;
    if (!needsDownload && (removed || artwork)) {
      clearInstallationProgress(selectedGame.id);
      const artworkFailed = artwork?.success === false;
      showModal({
        title: artworkFailed
          ? t('common.error')
          : removed
            ? t('installComponents.removedTitle')
            : t('installComponents.artworkTitle'),
        message: [
          removed && t('installComponents.removedMessage'),
          artwork?.success &&
            t('installComponents.artworkMessage', {
              context: installOptions.installSteamArtwork ? 'on' : 'off',
            }),
          artwork?.success &&
            artwork.visibleAfterSteamStart &&
            t('installComponents.artworkAfterSteamStart'),
          artwork?.success === false && artwork.error,
        ]
          .filter(G.isString)
          .join('\n\n'),
        type: artworkFailed ? 'error' : 'success',
      });
      return;
    }

    // Proceed with installation if needed
    const hasInstaller =
      selectedGame.installation_file_windows_path ||
      selectedGame.installation_file_linux_path;

    if (hasInstaller) {
      // Which file runs (and whether via Proton) is known only after extraction.
      showConfirm({
        title: t('runInstaller.exeTitle'),
        message: t('runInstaller.confirmMessage'),
        confirmText: t('runInstaller.confirm'),
        cancelText: t('common.cancel'),
        onConfirm: () => {
          void performInstallation(pendingInstallPath, installOptions);
        },
      });
      return;
    }

    await performInstallation(pendingInstallPath, installOptions);
  };

  const handleUninstall = async () => {
    if (!selectedGame || !installationInfo) {
      return;
    }

    const hasBackup = installationInfo.hasBackup !== false;
    const backupWarning = !hasBackup
      ? t('uninstall.noBackupWarning')
      : t('uninstall.backupWarning');

    showConfirm({
      title: t('uninstall.title'),
      message: t('uninstall.message', { name: selectedGame.name, backupWarning }),
      confirmText: t('uninstall.confirm'),
      cancelText: t('common.cancel'),
      onConfirm: async () => {
        const uninstall = async () => {
          try {
            setInstallationProgress(selectedGame.id, {
              isUninstalling: true,
            });

            const result: InstallResult =
              await window.electronAPI.uninstallTranslation(selectedGame);

            if (!result.success && result.error) {
              showModal({
                title: t('common.uninstallError'),
                message: result.error.message,
                type: 'error',
              });
              return;
            }

            // Track uninstallation event
            trackEvent('Actions', {
              'Game Id': selectedGame.id,
              'Game Name': selectedGame.name,
              Team: selectedGame.team || 'Unknown',
              Type: 'delete',
            });

            // Clear notified version so future installs will get notifications
            useSubscriptionsStore.getState().clearNotifiedVersion(selectedGame.id);

            showModal({
              title: t('uninstall.doneTitle'),
              message: t('uninstall.doneMessage', { name: selectedGame.name }),
              type: 'success',
            });
          } catch (error) {
            console.error('Uninstall error:', error);
            showModal({
              title: t('common.uninstallError'),
              message: error instanceof Error ? error.message : t('common.unknownError'),
              type: 'error',
            });
          }
        };
        await uninstall().finally(() => clearInstallationProgress(selectedGame.id));
      },
    });
  };

  const handlePauseDownload = async () => {
    if (!selectedGame || !isInstalling || isPaused) {
      return;
    }

    if (!window.electronAPI?.pauseDownload) {
      console.warn('[useInstallation] pauseDownload not available');
      return;
    }

    const result = await window.electronAPI.pauseDownload(selectedGame.id);
    if (result.success) {
      setInstallationProgress(selectedGame.id, {
        isPaused: true,
        statusKey: 'download.paused',
      });
    } else {
      showModal({
        title: t('common.error'),
        message: result.error || t('download.pauseFailed'),
        type: 'error',
      });
    }
  };

  const handleResumeDownload = async () => {
    if (!selectedGame || !isPaused) {
      return;
    }

    if (!isOnline) {
      showModal({
        title: t('installNetwork.offlineTitle'),
        message: t('installNetwork.offlineMessage'),
        type: 'error',
      });
      return;
    }

    // Before the await, so a cancel clicked meanwhile takes the running-download path
    setInstallationProgress(selectedGame.id, {
      isPaused: false,
      statusKey: 'download.resuming',
    });
    const paused = await window.electronAPI.getPausedDownload(selectedGame.id);
    if (!paused) {
      showModal({
        title: t('common.error'),
        message: t('download.resumeFailed'),
        type: 'error',
      });
      clearInstallationProgress(selectedGame.id);
      return;
    }

    // Not awaited: the progress card stays busy until this handler returns
    void performInstallation(paused.customGamePath, paused.options, 'resume');
  };

  const handleCancelDownload = async () => {
    if (!selectedGame) {
      return;
    }

    setInstallationProgress(selectedGame.id, { networkRetry: null });

    if (isPaused) {
      // Cancel paused download (clears paused state + .part file)
      await window.electronAPI.cancelPausedDownload(selectedGame.id);
    } else if (isInstalling) {
      // Abort active download
      await window.electronAPI.abortDownload(selectedGame.id);
    }

    clearInstallationProgress(selectedGame.id);
  };

  // The label is phase-independent: the icon and the progress card show how the install is going
  const getInstallButtonText = (): string => {
    if (!isOnline) {
      return t('installButton.offline');
    }
    if (isPlanned) {
      return t('installButton.planned');
    }
    if (isTechImprovement) {
      return t('installButton.techImprovement');
    }
    if (installationInfo?.hasInstallError && isUpdateAvailable) {
      return t('installButton.reload', { version: String(selectedGame?.version) });
    }
    if (isUpdateAvailable) {
      return t('installButton.update', { version: String(selectedGame?.version) });
    }
    if (installationInfo) {
      return t('installButton.reload', { version: installationInfo.version });
    }
    return t('installButton.install');
  };

  const handleRerunInstaller = async () => {
    const installerPath = installationInfo?.installerPath;
    if (!selectedGame || !installerPath) {
      console.warn('[useInstallation] No installer path available');
      return;
    }
    if (isRerunPending) {
      return;
    }

    try {
      const result = await runRerunInstaller(
        () =>
          window.electronAPI.rerunInstaller(installerPath, installationInfo?.protonPath),
        { isSuccess: (r) => r.success }
      );

      if (result.success) {
        showModal({
          title: t('runInstaller.finishedTitle'),
          message: t('runInstaller.finishedMessage'),
          type: 'success',
        });

        await checkInstallationStatus(selectedGame.id, selectedGame);
      } else {
        showModal({
          title: t('common.error'),
          message: result.error?.message || t('runInstaller.failed'),
          type: 'error',
        });
      }
    } catch (error) {
      console.error('[useInstallation] Error re-running installer:', error);
      showModal({
        title: t('common.error'),
        message: t('runInstaller.failed'),
        type: 'error',
      });
    }
  };

  return {
    isInstalling,
    isUninstalling,
    isWorkshopChangePending,
    isPaused,
    isWaitingForNetwork,
    installProgress,
    downloadProgress,
    statusMessage,
    statusTone,
    handleInstall,
    handleInstallOptionsConfirm,
    handleUninstall,
    handleRerunInstaller,
    handlePauseDownload,
    handleResumeDownload,
    handleCancelDownload,
    getInstallButtonText,
    installPhase,
    rerunPhase,
    showInstallOptions,
    closeInstallOptions,
    pendingInstallPath,
    availablePlatforms,
    steamArtworkApplied,
  };
}
