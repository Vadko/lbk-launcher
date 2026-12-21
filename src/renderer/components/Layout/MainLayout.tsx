import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import mainBg from '../../../../resources/main-bg.webp';
import winterBg from '../../../../resources/main-bg-winter.webp';
import { useDeepLink } from '../../hooks/useDeepLink';
import { useFestiveMode } from '../../hooks/useFestiveMode';
import { useGamepadModeNavigation } from '../../hooks/useGamepadModeNavigation';
import { useNavigateFromNotifications } from '../../hooks/useNavigateFromNotifications';
import { useSnowmanDrops } from '../../hooks/useSnowmanDrops';
import { useChangelogStore } from '../../store/useChangelogStore';
import { useConfirmStore } from '../../store/useConfirmStore';
import { useGamepadModeStore } from '../../store/useGamepadModeStore';
import { useModalStore } from '../../store/useModalStore';
import { useReviewAuthorStore } from '../../store/useReviewAuthorStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { useSteamPluginSetupStore } from '../../store/useSteamPluginSetupStore';
import { useStore } from '../../store/useStore';
import { AppLoader } from '../AppLoader/AppLoader';
import { FestiveBackdrop } from '../Festive/FestiveBackdrop';
import { GamepadHelpOverlay } from '../GamepadHints/GamepadHelpOverlay';
import { GamepadHints } from '../GamepadHints/GamepadHints';
import { ChangelogModal } from '../Modal/ChangelogModal';
import { ConfirmModal } from '../Modal/ConfirmModal';
import { GlobalModal } from '../Modal/GlobalModal';
import { PromoModal } from '../Modal/PromoModal';
import { ReviewAuthorPicker } from '../Modal/ReviewAuthorPicker/ReviewAuthorPicker';
import { SteamPluginSetupModal } from '../Modal/SteamPluginSetup/SteamPluginSetupModal';
import { NotificationModal } from '../Notifications/NotificationModal';
import { ToastNotifications } from '../Notifications/ToastNotifications';
import { SettingsModal } from '../Settings/SettingsModal';
import { Sidebar } from '../Sidebar/Sidebar';
import { SnowmanDrop } from '../Snowman/SnowmanDrop';
import { SnowmanModal } from '../Snowman/SnowmanModal';
import { SnowmanRulesModal } from '../Snowman/SnowmanRulesModal';
import { UpdateNotification } from '../UpdateNotification/UpdateNotification';
import { TitleBar } from './TitleBar';

interface MainLayoutProps {
  online: boolean;
  version: string;
  liquidGlassSupported: boolean;
}

export function MainLayout({ online, version, liquidGlassSupported }: MainLayoutProps) {
  // Select individual fields so MainLayout doesn't re-render on every settings
  // change (sortOrder, favorites, etc.) — only when these three flip.
  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled);
  const liquidGlassEnabled = useSettingsStore((s) => s.liquidGlassEnabled);
  const isGamepadMode = useGamepadModeStore((s) => s.isGamepadMode);
  const navigationArea = useGamepadModeStore((s) => s.navigationArea);
  const [showNotificationHistory, setShowNotificationHistory] = useState(false);
  const loaderVisible = useStore((s) => s.loaderVisible);
  const syncStatus = useStore((s) => s.syncStatus);
  const festive = useFestiveMode();

  // Mount modals only when actually open — otherwise they cost a full render
  // pass on every parent re-render (~270ms total for all of them during the
  // cold-start mount window).
  const confirmOpen = useConfirmStore((s) => s.isOpen);
  const globalModalOpen = useModalStore((s) => s.isOpen);
  const settingsModalOpen = useSettingsStore((s) => s.isSettingsModalOpen);
  const changelogModalOpen = useChangelogStore((s) => s.isOpen);
  const snowmanOpen = useSnowmanStore((s) => s.isOpen);
  const snowmanRulesOpen = useSnowmanStore((s) => s.isRulesOpen);
  const steamPluginSetupOpen = useSteamPluginSetupStore((s) => s.open);
  const reviewAuthorPickerOpen = useReviewAuthorStore((s) => s.isPickerOpen);

  const openHistory = () => setShowNotificationHistory(true);
  const closeHistory = () => setShowNotificationHistory(false);

  // Handle deep link navigation to a translation
  useDeepLink();
  useSnowmanDrops(festive);

  // Handle navigation from system notifications
  useNavigateFromNotifications();

  // Gamepad navigation (needs Router context)
  useGamepadModeNavigation(isGamepadMode);

  // On <html> too, so the gamepad focus styles reach modals portaled outside this layout
  useEffect(() => {
    document.documentElement.toggleAttribute('data-gamepad-mode', isGamepadMode);
  }, [isGamepadMode]);

  const isLiquidGlassActive = liquidGlassSupported && liquidGlassEnabled;
  const bgImageClass =
    'absolute inset-0 w-full h-auto top-0 left-0 object-cover object-top -z-10 pointer-events-none';
  const bgImage = festive ? winterBg : mainBg;

  return (
    <MotionConfig reducedMotion={animationsEnabled ? 'never' : 'always'}>
      {/* Loader overlay with fade animation */}
      <AnimatePresence>
        {loaderVisible && <AppLoader status={syncStatus} />}
      </AnimatePresence>

      <div
        className={`relative w-screen h-screen text-white ${!animationsEnabled ? 'no-animations' : ''} ${isLiquidGlassActive ? '' : 'bg-bg-dark'}`}
        data-gamepad-mode={isGamepadMode || undefined}
      >
        <TitleBar online={online} version={version} />

        {/* Main layout - changes based on gamepad mode */}
        {isGamepadMode ? (
          /* Gamepad layout: Header + Games strip on top, MainContent below */
          <div className="flex flex-col h-full pt-8 relative z-10">
            {/* Background image */}
            <img src={bgImage} alt="" className={bgImageClass} aria-hidden="true" />
            {festive && <FestiveBackdrop isHorizontal />}
            {/* Sidebar - hides when in main-content mode */}
            <div
              className={`transition-all duration-300 ease-in-out relative z-20 ${
                navigationArea === 'main-content'
                  ? 'max-h-0 opacity-0 overflow-hidden'
                  : 'max-h-75 opacity-100'
              }`}
            >
              <Sidebar onOpenHistory={openHistory} isHorizontal={true} />
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <Outlet />
            </div>
          </div>
        ) : (
          /* Normal layout: Vertical sidebar on left, MainContent on right */
          <div className="relative flex h-full pt-8 px-2 pb-2 gap-2 z-10">
            {/* Background image */}
            <img src={bgImage} alt="" className={bgImageClass} aria-hidden="true" />
            {festive && <FestiveBackdrop isHorizontal={false} />}
            <Sidebar onOpenHistory={openHistory} isHorizontal={false} />
            <Outlet />
          </div>
        )}

        {/* Update notifications */}
        <UpdateNotification />
        <ToastNotifications />
        {festive && <SnowmanDrop />}

        {/* Global modals — GlobalModal last so it renders on top of others.
            All gated by their own open state to avoid mounting cost when closed.
            PromoModal stays unconditional — it self-initializes on mount and
            decides whether to display via a delayed banner fetch. */}
        {confirmOpen && <ConfirmModal />}
        {settingsModalOpen && <SettingsModal />}
        {globalModalOpen && <GlobalModal />}
        {steamPluginSetupOpen && <SteamPluginSetupModal />}
        {changelogModalOpen && <ChangelogModal />}
        {festive && snowmanOpen && <SnowmanModal />}
        {festive && snowmanRulesOpen && <SnowmanRulesModal />}
        {showNotificationHistory && (
          <NotificationModal isOpen={showNotificationHistory} onClose={closeHistory} />
        )}
        <PromoModal />
        {/* Last dialog in the DOM: it opens over a composer or FeedbackModal and takes the gamepad from them */}
        {reviewAuthorPickerOpen && <ReviewAuthorPicker />}

        {/* Gamepad hints */}
        <GamepadHints />
        <GamepadHelpOverlay />
      </div>
    </MotionConfig>
  );
}
