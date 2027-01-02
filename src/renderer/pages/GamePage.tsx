import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Download, Play, RefreshCw, ReplaceAll } from 'lucide';
import {
  EyeOffIcon,
  FileEditIcon,
  HeartIcon,
  SettingsIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import type { AdEventType } from '@/main/ad-events';
import type { BannerData } from '@/main/db/banners-api';
import { t } from '@/shared/i18n/i18n';
import type { BannerType } from '@/shared/types.ts';
import { AuthorsList } from '../components/MainContent/AuthorsList';
import { DownloadProgressCard } from '../components/MainContent/DownloadProgressCard';
import { FundraisingProgressCard } from '../components/MainContent/FundraisingProgressCard';
import Gallery from '../components/MainContent/Gallery';
import { GameHero } from '../components/MainContent/GameHero';
import { GameReviewsTab } from '../components/MainContent/GameReviewsTab';
import { type GameTab, GameTabs } from '../components/MainContent/GameTabs';
import { ImportantNotice } from '../components/MainContent/ImportantNotice';
import { InfoCard } from '../components/MainContent/InfoCard';
import { InstallationStatusBadge } from '../components/MainContent/InstallationStatusBadge';
import { InstallationStatusMessage } from '../components/MainContent/InstallationStatusMessage';
import { RecommendedGamesSection } from '../components/MainContent/RecommendedGamesSection';
import { SocialLinksCard } from '../components/MainContent/SocialLinksCard';
import { StatusCard } from '../components/MainContent/StatusCard';
import { VideoCard } from '../components/MainContent/VideoCard';
import { AuthorSubscriptionModal } from '../components/Modal/AuthorSubscriptionModal';
import { FeedbackModal } from '../components/Modal/FeedbackModal';
import { InstallOptionsDialog } from '../components/Modal/InstallOptionsDialog';
import { Placement } from '../components/Placements/Placement';
import { TwitchStreamPopup } from '../components/Streams/TwitchStreamPopup';

import { AppActionIcon } from '../components/ui/AppActionIcon';
import { Button } from '../components/ui/Button';
import { MarkdownText } from '../components/ui/MarkdownText';
import { SubscribeButton } from '../components/ui/SubscribeButton';
import { TeamSubscribeButton } from '../components/ui/TeamSubscribeButton';
import { Tooltip } from '../components/ui/Tooltip';
import { WorkshopInstallButton } from '../components/ui/WorkshopInstallButton';
import { isSpecialTranslator } from '../constants/specialTranslators';
import { type ActionPhase, useActionPhase } from '../hooks/useActionPhase';
import { useGameTabFromUrl } from '../hooks/useGameTabFromUrl';
import { useGameTombstone } from '../hooks/useGameTombstone';
import { useInstallation } from '../hooks/useInstallation';
import {
  useHasEverInstalledTranslation,
  useIsTranslationInstalledForGame,
} from '../hooks/useInstalledTranslations';
import { useTabPanelScroll } from '../hooks/useTabPanelScroll';
import { useRecommendedGames } from '../queries/useRecommendedGames';
import { useAuthorPromptStore } from '../store/useAuthorPromptStore';
import { useGamepadModeStore } from '../store/useGamepadModeStore';
import { useModalStore } from '../store/useModalStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useStore } from '../store/useStore';
import { useSubscriptionsStore } from '../store/useSubscriptionsStore';
import { trackEvent } from '../utils/analytics';
import { isTranslationInstallable } from '../utils/gameStatus';
import { reviewCounts } from '../utils/reviewCounts';

interface BannerInfo {
  data: BannerData | null;
  isKuli: boolean;
  support_url: string | null;
  placementType: BannerType | null;
}

const EMPTY_BANNER_INFO: BannerInfo = {
  data: null,
  isKuli: false,
  support_url: null,
  placementType: null,
};

const RECOMMENDED_LIMIT = 9;

/**
 * Detailed game information page
 * Displays all info, banners, install buttons, etc.
 */
export function GamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();

  const {
    selectedGame,
    setSelectedGame,
    checkInstallationStatus,
    installedTranslations,
  } = useStore();

  const { showModal } = useModalStore();
  const {
    showAdultGames,
    openSettingsModal,
    createBackupBeforeInstall,
    steamCustomArtworkEnabled,
  } = useSettingsStore();
  const markGameAsPrompted = useSubscriptionsStore((state) => state.markGameAsPrompted);
  const {
    phase: launchPhase,
    isPending: isLaunching,
    run: runLaunch,
    reset: resetLaunch,
  } = useActionPhase();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [workshopDialogHost, setWorkshopDialogHost] = useState<HTMLDivElement | null>(
    null
  );
  // Each open mounts a fresh form, while a closing one keeps its content through the exit animation
  const [feedbackOpens, setFeedbackOpens] = useState(0);
  const openFeedback = () => {
    setShowFeedbackModal(true);
    setFeedbackOpens((count) => count + 1);
  };
  const isTombstoned = useGameTombstone(gameId);
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);

  useEffect(() => {
    resetLaunch();
  }, [gameId, resetLaunch]);

  const installationInfo = selectedGame
    ? installedTranslations.get(selectedGame.id)
    : undefined;

  const isCheckingStatus = useStore(
    (state) => !!selectedGame && state.isCheckingInstallationStatus(selectedGame.id)
  );
  const isCheckingInstallation = !installationInfo && isCheckingStatus;

  const isGameInstalledOnSystem = useStore(
    (state) => !!selectedGame && state.isGameDetected(selectedGame.id)
  );
  const isTranslationInstalled = useIsTranslationInstalledForGame(selectedGame?.id);
  const hasEverInstalledTranslation = useHasEverInstalledTranslation(selectedGame?.id);
  const canLeaveFeedback = isTranslationInstalled || hasEverInstalledTranslation;
  const isUpdateAvailable =
    installationInfo &&
    selectedGame &&
    selectedGame.version &&
    installationInfo.version !== selectedGame.version;
  const isPlanned = selectedGame?.status === 'planned';
  const isTechImprovement = selectedGame?.status === 'tech-improvement';
  const isInstallable = selectedGame
    ? isTranslationInstallable(selectedGame.status)
    : false;
  const isAdultBlurred = selectedGame?.is_adult && !showAdultGames;

  // Load the game if it's not already in selectedGame
  useEffect(() => {
    if (!gameId) {
      navigate('/');
      return;
    }

    let isCancelled = false; // Race condition protection

    const loadGame = async () => {
      // If a game with the right ID is already selected, no need to reload
      if (selectedGame?.id === gameId) {
        return;
      }

      // Clear selectedGame if gameId changed (so the old game isn't shown)
      // Not sure why this was added, but it seems to cause issues with the gamepad and switching games
      // if (selectedGame?.id && selectedGame.id !== gameId) {
      //   setSelectedGame(null);
      // }

      try {
        const games = await window.electronAPI.fetchGamesByIds([gameId]);

        // Check whether the request was cancelled (user navigated to another game)
        if (isCancelled) {
          console.log('[GamePage] Request cancelled, not updating selectedGame');
          return;
        }

        if (games.length > 0) {
          // Extra check: is it still the same gameId in the URL
          // (protection against rapid clicks on different games)
          if (games[0].id === gameId) {
            setSelectedGame(games[0]);
          } else {
            console.log('[GamePage] Game ID mismatch, skipping setSelectedGame');
          }
        } else {
          // Game not found, navigating back to the home page
          navigate('/');
        }
      } catch (error) {
        console.error('[GamePage] Failed to load game:', error);
        // Don't navigate if the request was cancelled
        if (!isCancelled) {
          navigate('/');
        }
      }
    };

    loadGame();

    // Cleanup: mark the request as cancelled on unmount or gameId change
    return () => {
      isCancelled = true;
    };
  }, [gameId, selectedGame, setSelectedGame, navigate]);

  const selectedGameId = selectedGame?.id;
  const selectedGameSlug = selectedGame?.slug;

  const recommended = useRecommendedGames(selectedGameId, RECOMMENDED_LIMIT);
  const { barRef, panelRef, showPanel } = useTabPanelScroll();
  // A link to the tab alone scrolls once the list has rendered, since a loading list is too short to reach
  const [revealReviews, setRevealReviews] = useState(false);
  const requestReviewsReveal = () => setRevealReviews(true);
  const handleReviewsRevealed = () => {
    setRevealReviews(false);
    showPanel();
  };
  const { tab, setTab, focus, clearFocus } = useGameTabFromUrl(
    selectedGameId,
    requestReviewsReveal
  );
  // The panel renders first, so the scroll is measured against the picked tab's height
  const selectTab = (next: GameTab) => {
    flushSync(() => setTab(next));
    showPanel();
  };
  const gameTabs: GameTab[] = recommended.isHidden
    ? ['info', 'reviews']
    : ['info', 'recommended', 'reviews'];
  const activeTab = gameTabs.includes(tab) ? tab : 'info';

  const {
    data: banners,
    isError: bannersFailed,
    isPlaceholderData: isPreviousBanner,
  } = useQuery({
    queryKey: ['game-banners', selectedGameId, selectedGameSlug],
    queryFn:
      selectedGameId && selectedGameSlug !== undefined
        ? () => window.electronAPI.fetchBannersForGame(selectedGameId, selectedGameSlug)
        : skipToken,
    staleTime: Infinity,
    // Every visit asks again: each answer is one serve with its own events, and a filled one counts toward the daily cap
    gcTime: 0,
    placeholderData: keepPreviousData,
  });

  const [narrowBanner, setNarrowBanner] = useState<HTMLElement | null>(null);
  const [squareBanner, setSquareBanner] = useState<HTMLElement | null>(null);
  const bannerInfo: BannerInfo =
    !selectedGame || (!banners && !bannersFailed)
      ? EMPTY_BANNER_INFO
      : {
          data: banners?.banner || null,
          isKuli: banners?.isKuli || false,
          support_url: selectedGame.support_url || null,
          placementType:
            banners?.banner?.type ??
            (banners?.isKuli ? 'narrow' : null) ??
            (selectedGame.support_url ? 'small_square' : null) ??
            null,
        };

  const bannerViewKey = isPreviousBanner
    ? null
    : (banners?.serveId ?? selectedGameId ?? null);

  const recordAdEvent = (type: AdEventType) => {
    if (banners?.banner && banners.serveId) {
      void window.electronAPI.recordAdEvent(banners.serveId, type);
    }
  };

  // Mixpanel and the campaign's counter in the admin's list, which older launchers feed too
  const trackBannerImpression = (action: 'view' | 'click') => {
    const banner = bannerInfo?.data;
    const content = banner?.id ? 'ads' : bannerInfo?.isKuli ? 'kuli' : 'support';

    trackEvent('ads-placement', {
      ...(banner?.id ? { 'Banner Id': banner.id } : {}),
      Content: content,
      Type: bannerInfo?.placementType ?? 'unknown',
      'Game Name': selectedGame?.name ?? '',
      'Game Id': selectedGame?.id ?? '',
      Action: action,
    });

    if (banner?.id) {
      window.electronAPI?.recordBannerImpression?.(banner.id, action);
    }
    recordAdEvent(action);
  };

  const handleBannerView = () => {
    trackBannerImpression('view');
  };

  const handleBannerViewable = () => {
    recordAdEvent('viewable');
  };

  const handleBannerClick = () => {
    trackBannerImpression('click');
  };

  // Offered once a first install of this game finishes, wherever the install was started
  const showAuthorSubscriptionModal = useAuthorPromptStore(
    (state) => state.gameId !== null && state.gameId === selectedGameId
  );
  const handleCloseAuthorSubscriptionModal = () => {
    useAuthorPromptStore.getState().dismiss();
    if (selectedGameId) {
      markGameAsPrompted(selectedGameId);
    }
  };

  // Use installation hook
  const {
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
  } = useInstallation({
    selectedGame,
    isUpdateAvailable: !!isUpdateAvailable,
    installationInfo,
    isOnline,
    isCheckingInstallation,
  });

  const selectedGameUpdatedAt = selectedGame?.updated_at;
  // Keyed on updated_at, which counters (likes, downloads) leave alone, so a counter push does not re-read the disk
  useEffect(() => {
    const game = useStore.getState().selectedGame;
    if (game && game.kind !== 'workshop') {
      checkInstallationStatus(game.id, game);
    }
  }, [selectedGameId, selectedGameUpdatedAt, checkInstallationStatus]);

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      console.log('[GamePage] Internet connection restored');
    };

    const handleOffline = async () => {
      setIsOnline(false);
      console.log('[GamePage] Internet connection lost');

      // Don't abort if paused or already waiting — download is already stopped
      if (selectedGame && isInstalling && !isPaused && !isWaitingForNetwork) {
        console.log('[GamePage] Aborting download due to connection loss');
        await window.electronAPI?.abortDownload(selectedGame.id, 'NETWORK_LOST');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [selectedGame, isInstalling, isPaused, isWaitingForNetwork]);

  const handleSupport = () => {
    if (!selectedGame?.support_url) {
      return;
    }

    // Track support click
    if (window.electronAPI?.trackSupportClick) {
      window.electronAPI.trackSupportClick(selectedGame.id);
    }

    if (window.electronAPI) {
      window.electronAPI.openExternal(selectedGame.support_url);
    } else {
      window.open(selectedGame.support_url, '_blank');
    }
  };

  const handleLaunchGame = async () => {
    if (
      !selectedGame ||
      isLaunching ||
      !isGameInstalledOnSystem ||
      !isTranslationInstalled
    ) {
      return;
    }

    try {
      console.log(`[UI] Launching game: ${selectedGame.name} (${selectedGame.id})`);
      const result = await runLaunch(() => window.electronAPI.launchGame(selectedGame), {
        isSuccess: (r) => r.success,
      });

      if (!result.success && result.error) {
        showModal({
          title: t('launch.errorTitle'),
          message: result.error,
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Launch game error:', error);
      showModal({
        title: t('launch.errorTitle'),
        message: error instanceof Error ? error.message : t('launch.failed'),
        type: 'error',
      });
    }
  };
  // Steam handles Workshop installs: we have neither an archive nor an install to disk
  const isWorkshop = selectedGame?.kind === 'workshop';

  const installButtonPhase: ActionPhase =
    isInstalling && !isPaused ? 'pending' : installPhase;
  const installHint =
    isTechImprovement && isOnline && !isTombstoned
      ? t('installButton.techImprovementHint')
      : null;
  const installVariant =
    isGameInstalledOnSystem && isTranslationInstalled ? 'secondary' : 'primary';

  // Early return if there's no game (after all hooks!)
  if (!selectedGame) {
    return null;
  }
  const counts = reviewCounts(selectedGame);
  // Adult content overlay
  if (isAdultBlurred) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
        <div className="glass-card-no-motion max-w-md p-8">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-linear-to-br/srgb from-red-500/20 to-pink-500/20 flex items-center justify-center">
            <EyeOffIcon size={40} className="text-red-400" />
          </div>
          <h2 className="text-xl font-head font-semibold text-text-main mb-3">
            {t('adultWarning.title')}
          </h2>
          <p className="text-text-muted mb-6">{t('adultWarning.message')}</p>
          <Button
            variant="gradient"
            onClick={openSettingsModal}
            className="inline-flex items-center"
            icon={<SettingsIcon size={20} />}
          >
            {t('adultWarning.openSettings')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Install Options Dialog for games with voice archive */}
      {selectedGame && (
        <InstallOptionsDialog
          isOpen={showInstallOptions}
          onClose={closeInstallOptions}
          onConfirm={handleInstallOptionsConfirm}
          game={selectedGame}
          defaultCreateBackup={createBackupBeforeInstall}
          defaultSteamArtwork={steamCustomArtworkEnabled}
          installationInfo={installationInfo}
          isCustomPath={
            !!pendingInstallPath ||
            installationInfo?.isCustomPath ||
            !isGameInstalledOnSystem
          }
          installsIntoChosenFolder={!!pendingInstallPath}
          availablePlatforms={availablePlatforms}
          steamArtworkApplied={steamArtworkApplied}
        />
      )}

      <div ref={setWorkshopDialogHost} />

      {/* Author Subscription Modal - shows after first installation */}
      {selectedGame && selectedGame.team && (
        <AuthorSubscriptionModal
          isOpen={showAuthorSubscriptionModal}
          onClose={handleCloseAuthorSubscriptionModal}
          gameName={selectedGame.name}
          team={selectedGame.team}
        />
      )}

      {/* Feedback Modal */}
      {selectedGame && (
        <FeedbackModal
          key={feedbackOpens}
          isOpen={showFeedbackModal}
          onClose={() => setShowFeedbackModal(false)}
          gameId={selectedGame.id}
          gameName={selectedGame.name}
        />
      )}

      <div
        data-gamepad-main-content
        className={`flex-1 overflow-y-auto px-8 custom-scrollbar grid gap-6 ${isGamepadMode ? 'py-6' : ''}`}
      >
        <LayoutGroup>
          <GameHero game={selectedGame} />

          {isTombstoned && (
            <div className="glass-card-no-motion border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-amber-100">
              {t('gamePage.tombstone')}
            </div>
          )}

          {/* Actions block */}
          <div
            ref={barRef}
            data-gamepad-sticky
            className="game-actions sticky top-0 z-10"
          >
            <div className="game-actions-card glass-card-no-motion flex items-start gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                {/* Primary actions */}
                {selectedGame && isGameInstalledOnSystem && isTranslationInstalled && (
                  <Button
                    variant="primary"
                    width="narrow"
                    icon={
                      <AppActionIcon
                        phase={launchPhase}
                        icon={Play}
                        size={20}
                        inheritColor
                      />
                    }
                    onClick={handleLaunchGame}
                    aria-busy={isLaunching}
                    disabled={isInstalling || isUninstalling || isWorkshopChangePending}
                    data-gamepad-action
                    data-gamepad-primary-action
                  >
                    {t('gameActions.play')}
                  </Button>
                )}
                {isWorkshop && (
                  <WorkshopInstallButton
                    key={selectedGame.id}
                    game={selectedGame}
                    dialogHost={workshopDialogHost}
                    isGameInstalledOnSystem={isGameInstalledOnSystem}
                    isOnline={isOnline}
                    isTombstoned={isTombstoned}
                  />
                )}
                {!isWorkshop && (
                  <Tooltip content={installHint} align="right" multiline>
                    <Button
                      variant={installVariant}
                      width="narrow"
                      icon={
                        <AppActionIcon
                          phase={installButtonPhase}
                          icon={isUpdateAvailable ? RefreshCw : Download}
                          size={20}
                          inheritColor={installVariant === 'primary'}
                        />
                      }
                      onClick={() => void handleInstall()}
                      aria-busy={installButtonPhase === 'pending'}
                      disabled={
                        isInstalling ||
                        isUninstalling ||
                        !isInstallable ||
                        !isOnline ||
                        isTombstoned
                      }
                      title={
                        isTombstoned
                          ? t('gameActions.removedFromCatalog')
                          : !isOnline
                            ? t('gameActions.offline')
                            : undefined
                      }
                      data-gamepad-primary-action
                      data-gamepad-action
                    >
                      {getInstallButtonText()}
                    </Button>
                  </Tooltip>
                )}
                {!isWorkshop &&
                  installationInfo?.installerPath &&
                  !isInstalling &&
                  !isUninstalling && (
                    <Button
                      variant="secondary"
                      width="narrow"
                      icon={
                        <AppActionIcon phase={rerunPhase} icon={ReplaceAll} size={20} />
                      }
                      onClick={() => void handleRerunInstaller()}
                      aria-busy={rerunPhase === 'pending'}
                      data-gamepad-action
                      title={t('gameActions.rerunTitle')}
                    >
                      {t('gameActions.rerun')}
                    </Button>
                  )}
                {!isWorkshop && installationInfo && !isInstalling && (
                  <Button
                    variant="secondary"
                    width="narrow"
                    icon={<Trash2Icon size={20} />}
                    onClick={handleUninstall}
                    disabled={isUninstalling}
                    title={t('gameActions.uninstallTitle')}
                    data-gamepad-action
                  />
                )}
                {/* Separator */}
                <div className="hidden sm:block w-0 h-10 border-l border-border-hover last:hidden" />

                {/* Secondary actions */}
                {(isPlanned || isTechImprovement) && (
                  <SubscribeButton
                    gameId={selectedGame.id}
                    gameName={selectedGame.name}
                    gameStatus={selectedGame.status}
                    variant="amber"
                    data-gamepad-action
                  />
                )}
                {selectedGame.support_url &&
                  bannerInfo.placementType &&
                  !(
                    bannerInfo.placementType === 'small_square' && !bannerInfo.data?.id
                  ) && (
                    <Button
                      variant="accent"
                      width="narrow"
                      icon={<HeartIcon size={20} />}
                      onClick={handleSupport}
                      data-gamepad-action
                      className="support-button"
                    >
                      {t('gameActions.support')}
                    </Button>
                  )}
                {canLeaveFeedback && (
                  <Button
                    variant="secondary"
                    width="narrow"
                    icon={<FileEditIcon size={20} />}
                    onClick={openFeedback}
                    data-gamepad-action
                    className="support-button"
                  >
                    {t('gameActions.feedback')}
                  </Button>
                )}
              </div>
              <GameTabs
                gameId={selectedGame.id}
                reviewCounts={counts}
                tabs={gameTabs}
                activeTab={activeTab}
                onChange={selectTab}
              />
            </div>
          </div>

          <div className="game-actions-info glass-card-no-motion flex gap-3 flex-wrap empty:hidden">
            {installationInfo && !isInstalling && (
              <>
                <InstallationStatusBadge
                  isUpdateAvailable={!!isUpdateAvailable}
                  installedVersion={installationInfo.version}
                  hasInstallError={installationInfo.hasInstallError}
                  newVersion={selectedGame.version}
                />
                <div className="divider w-0 h-auto border-l border-border-hover last:hidden" />
              </>
            )}
            <ImportantNotice game={selectedGame} />
          </div>

          {(isInstalling || isPaused || isWaitingForNetwork || isUninstalling) && (
            <div className="space-y-4">
              {(isInstalling || isPaused || isWaitingForNetwork) && (
                <div className="glass-card-no-motion">
                  {downloadProgress && downloadProgress.totalBytes > 0 ? (
                    <DownloadProgressCard
                      progress={installProgress}
                      downloadProgress={downloadProgress}
                      isPaused={isPaused}
                      onPause={handlePauseDownload}
                      onResume={handleResumeDownload}
                      onCancel={handleCancelDownload}
                    />
                  ) : (
                    <div>
                      <InstallationStatusMessage
                        statusMessage={statusMessage}
                        statusTone={statusTone}
                        isUpdateAvailable={!!isUpdateAvailable}
                        isOnline={isOnline}
                        isInstalling={isInstalling}
                        progress={installProgress}
                      />
                      {isWaitingForNetwork && (
                        <div className="mt-3 flex justify-end">
                          <button
                            onClick={handleCancelDownload}
                            className="px-4 py-1.5 rounded-lg text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 transition-colors"
                          >
                            {t('gameActions.cancel')}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {isUninstalling && (
                <div className="glass-card-no-motion">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm font-medium text-text-main">
                      {t('gamePage.uninstalling')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Author card */}
          {selectedGame.team && (
            <div className="glass-card-no-motion">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${isSpecialTranslator(selectedGame.team) ? 'bg-yellow-500/20' : 'bg-color-main/20'}`}
                  >
                    <UsersIcon
                      size={20}
                      className={
                        isSpecialTranslator(selectedGame.team)
                          ? 'text-yellow-400'
                          : 'text-color-main'
                      }
                    />
                  </div>
                  <div>
                    <div className="text-xs text-text-muted">
                      {selectedGame.team.includes(',')
                        ? t('gameAuthors.many')
                        : t('gameAuthors.one')}
                    </div>
                    <AuthorsList team={selectedGame.team} maxVisible={3} />
                  </div>
                </div>
                <TeamSubscribeButton teamName={selectedGame.team} data-gamepad-action />
              </div>
            </div>
          )}

          {/* Narrow placement */}
          <AnimatePresence mode="wait">
            {bannerInfo.placementType === 'narrow' && (
              <motion.div
                key="narrow"
                ref={setNarrowBanner}
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Placement
                  banner={bannerInfo.data}
                  placementType="narrow"
                  viewKey={bannerViewKey}
                  isKuli={bannerInfo.isKuli}
                  onView={handleBannerView}
                  onViewable={handleBannerViewable}
                  onClick={handleBannerClick}
                  className="placement-long"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Info cards */}
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-w-0">
              <StatusCard game={selectedGame} />
              <InfoCard game={selectedGame} />
            </div>
            <motion.div
              ref={setSquareBanner}
              animate={{
                width: bannerInfo.placementType === 'small_square' ? 320 : 0,
                opacity: bannerInfo.placementType === 'small_square' ? 1 : 0,
                display: bannerInfo.placementType === 'small_square' ? 'block' : 'none',
              }}
              initial={false}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="overflow-x-clip shrink-0 mb-auto"
            >
              <div className="w-[320px] h-full">
                <Placement
                  banner={bannerInfo.data}
                  placementType="small_square"
                  // Always mounted, and still laid out while it collapses for a narrow banner
                  viewKey={
                    bannerInfo.placementType === 'small_square' ? bannerViewKey : null
                  }
                  supportUrl={selectedGame.support_url || undefined}
                  onView={handleBannerView}
                  onViewable={handleBannerViewable}
                  onClick={handleBannerClick}
                  className="placement h-full"
                />
              </div>
            </motion.div>
          </div>

          <div ref={panelRef} className="grid gap-6 min-w-0">
            {activeTab === 'reviews' ? (
              <GameReviewsTab
                key={selectedGame.id}
                gameId={selectedGame.id}
                gameName={selectedGame.name}
                reviewCounts={counts}
                canLeaveFeedback={canLeaveFeedback}
                onLeaveFeedback={openFeedback}
                focus={focus}
                onFocusHandled={clearFocus}
                reveal={revealReviews}
                onRevealed={handleReviewsRevealed}
              />
            ) : activeTab === 'recommended' ? (
              <RecommendedGamesSection
                gameId={selectedGame.id}
                gameName={selectedGame.name}
                games={recommended.games}
                isLoading={recommended.isLoading}
              />
            ) : (
              <>
                {/* Donate */}
                {selectedGame.fundraising_goal && selectedGame.fundraising_goal > 0 && (
                  <motion.div
                    layout="position"
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                  >
                    <FundraisingProgressCard
                      key={selectedGame.id}
                      current={selectedGame.fundraising_current || 0}
                      goal={selectedGame.fundraising_goal}
                      supportUrl={selectedGame.support_url}
                    />
                  </motion.div>
                )}

                {/* Translate description */}
                {selectedGame.description && (
                  <motion.section
                    layout="position"
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="glass-card-no-motion min-w-0"
                  >
                    <h3 className="text-lg font-head font-semibold text-text-main mb-3">
                      {t('gameSections.aboutTranslation')}
                    </h3>
                    <MarkdownText
                      text={selectedGame.description}
                      className="text-text-muted leading-relaxed wrap-break-word"
                    />
                  </motion.section>
                )}

                {/* Video */}
                {selectedGame.video_url && (
                  <motion.div
                    layout="position"
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                  >
                    <VideoCard videoUrl={selectedGame.video_url} />
                  </motion.div>
                )}

                {/* Gallery */}
                {selectedGame.screenshots && (
                  <motion.section
                    layout="position"
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                  >
                    <div className="glass-card-no-motion">
                      <Gallery
                        slides={selectedGame.screenshots}
                        spaceBetween={30}
                        slidesPerView={3}
                        pagination={false}
                        thumbs={true}
                        loop={true}
                        updated_at={selectedGame.updated_at}
                      />
                    </div>
                  </motion.section>
                )}

                {/* Game description */}
                {selectedGame.game_description && (
                  <motion.section
                    layout="position"
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="glass-card-no-motion min-w-0"
                  >
                    <h3 className="text-lg font-head font-semibold text-text-main mb-3">
                      {t('gameSections.aboutGame')}
                    </h3>
                    <MarkdownText
                      text={selectedGame.game_description}
                      className="text-text-muted leading-relaxed wrap-break-word"
                    />
                  </motion.section>
                )}

                {/* Links */}
                <motion.div
                  layout="position"
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="flex gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <SocialLinksCard game={selectedGame} />
                  </div>
                </motion.div>
              </>
            )}
          </div>
        </LayoutGroup>
        {(banners || bannersFailed) && !isPreviousBanner && (
          <TwitchStreamPopup
            gameId={selectedGame.id}
            narrowBanner={narrowBanner}
            // Without an id it is our own support block, which nobody pays for
            squareBanner={bannerInfo.data?.id ? squareBanner : null}
          />
        )}
      </div>
    </>
  );
}
