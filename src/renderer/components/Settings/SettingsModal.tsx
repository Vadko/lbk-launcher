import { SparklesIcon } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { APP_VERSION } from '../../constants/appVersion';
import { useChangelogStore } from '../../store/useChangelogStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { trackEvent } from '../../utils/analytics';
import { Modal } from '../Modal/Modal';
import { PrivacyPolicyModal } from '../Modal/PrivacyPolicyModal';
import { SendLogsModal } from '../Modal/SendLogsModal';
import { TermsOfServiceModal } from '../Modal/TermsOfServiceModal';
import { CreditsSection } from './CreditsSection';
import { DataResetActions } from './DataResetActions';
import { DevToolsSection } from './DevToolsSection';
import { FeedbackLink } from './FeedbackLink';
import { KurinSyncCard } from './KurinSyncCard';
import { LanguageSetting } from './LanguageSetting';
import { LbkSteamShortcutCard } from './LbkSteamShortcutCard';
import { LegalLinks } from './LegalLinks';
import { LogsCard } from './LogsCard';
import { PerformanceSettings } from './PerformanceSettings';
import { SettingItem } from './SettingItem';
import { SettingsActionCard } from './SettingsActionCard';
import { SteamBridgeStatusCard } from './SteamBridgeStatusCard';
import { SteamCefSetting } from './SteamCefSetting';
import { SteamCollectionSyncCard } from './SteamCollectionSyncCard';
import { UnlockTranslationCard } from './UnlockTranslationCard';
import { WineBottlesCard } from './WineBottlesCard';

export function SettingsModal() {
  const isSettingsModalOpen = useSettingsStore((state) => state.isSettingsModalOpen);
  const closeSettingsModal = useSettingsStore((state) => state.closeSettingsModal);
  const createBackupBeforeInstall = useSettingsStore(
    (state) => state.createBackupBeforeInstall
  );
  const toggleCreateBackup = useSettingsStore((state) => state.toggleCreateBackup);
  const showAdultGames = useSettingsStore((state) => state.showAdultGames);
  const toggleShowAdultGames = useSettingsStore((state) => state.toggleShowAdultGames);
  const hideAiTranslations = useSettingsStore((state) => state.hideAiTranslations);
  const toggleHideAiTranslations = useSettingsStore(
    (state) => state.toggleHideAiTranslations
  );
  const showRecommendations = useSettingsStore((state) => state.showRecommendations);
  const toggleRecommendations = useSettingsStore((state) => state.toggleRecommendations);
  const notificationSoundsEnabled = useSettingsStore(
    (state) => state.notificationSoundsEnabled
  );
  const toggleNotificationSounds = useSettingsStore(
    (state) => state.toggleNotificationSounds
  );
  const uiSoundsEnabled = useSettingsStore((state) => state.uiSoundsEnabled);
  const toggleUiSounds = useSettingsStore((state) => state.toggleUiSounds);
  const steamCustomArtworkEnabled = useSettingsStore(
    (state) => state.steamCustomArtworkEnabled
  );
  const toggleSteamCustomArtwork = useSettingsStore(
    (state) => state.toggleSteamCustomArtwork
  );
  const productAnalyticsEnabled = useSettingsStore(
    (state) => state.productAnalyticsEnabled
  );
  const toggleProductAnalytics = useSettingsStore(
    (state) => state.toggleProductAnalytics
  );
  const localizationAnalyticsEnabled = useSettingsStore(
    (state) => state.localizationAnalyticsEnabled
  );
  const toggleLocalizationAnalytics = useSettingsStore(
    (state) => state.toggleLocalizationAnalytics
  );
  const crashDiagnosticsEnabled = useSettingsStore(
    (state) => state.crashDiagnosticsEnabled
  );
  const toggleCrashDiagnostics = useSettingsStore(
    (state) => state.toggleCrashDiagnostics
  );

  // Nested dialogs render beside the Settings modal: inside its transformed panel a fixed overlay would be clipped
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isSendLogsModalOpen, setIsSendLogsModalOpen] = useState(false);

  return (
    <>
      <Modal
        isOpen={isSettingsModalOpen}
        onClose={closeSettingsModal}
        title={t('settings.title')}
      >
        <div className="space-y-4">
          <LanguageSetting />
          <FeedbackLink />
          <LogsCard onSendLogs={() => setIsSendLogsModalOpen(true)} />
          <PerformanceSettings />
          <SettingItem
            id="backup"
            title={t('settings.backup.title')}
            description={t('settings.backup.description')}
            enabled={createBackupBeforeInstall}
            onChange={toggleCreateBackup}
          />
          <SteamCefSetting />
          <SteamBridgeStatusCard isOpen={isSettingsModalOpen} />
          <SettingItem
            id="steam-custom-artwork"
            title={t('settings.steamArtwork.title')}
            description={t('settings.steamArtwork.description')}
            enabled={steamCustomArtworkEnabled}
            onChange={toggleSteamCustomArtwork}
          />
          <SettingItem
            id="adult-games"
            title={t('settings.adultGames.title')}
            description={t('settings.adultGames.description')}
            enabled={showAdultGames}
            onChange={toggleShowAdultGames}
          />
          <SettingItem
            id="ai-translations"
            title={t('settings.aiTranslations.title')}
            description={t('settings.aiTranslations.description')}
            enabled={hideAiTranslations}
            onChange={toggleHideAiTranslations}
          />
          <SettingItem
            id="recommendations"
            title={t('settings.recommendations.title')}
            description={t('settings.recommendations.description')}
            enabled={showRecommendations}
            onChange={() => {
              trackEvent('Toggle recommendations', { Enabled: !showRecommendations });
              toggleRecommendations();
            }}
          />
          <SettingItem
            id="notification-sounds"
            title={t('settings.notificationSounds.title')}
            description={t('settings.notificationSounds.description')}
            enabled={notificationSoundsEnabled}
            onChange={toggleNotificationSounds}
          />
          <SettingItem
            id="gamepad-sounds"
            title={t('settings.uiSounds.title')}
            description={t('settings.uiSounds.description')}
            enabled={uiSoundsEnabled}
            onChange={toggleUiSounds}
          />
          <SettingItem
            id="product-analytics"
            title={t('settings.productAnalytics.title')}
            description={t('settings.productAnalytics.description')}
            enabled={productAnalyticsEnabled}
            onChange={toggleProductAnalytics}
          />
          <SettingItem
            id="localization-analytics"
            title={t('settings.localizationAnalytics.title')}
            description={t('settings.localizationAnalytics.description')}
            enabled={localizationAnalyticsEnabled}
            onChange={toggleLocalizationAnalytics}
          />
          <SettingItem
            id="crash-diagnostics"
            title={t('settings.crashDiagnostics.title')}
            description={t('settings.crashDiagnostics.description')}
            enabled={crashDiagnosticsEnabled}
            onChange={toggleCrashDiagnostics}
          />
          <SteamCollectionSyncCard />
          <KurinSyncCard />
          {window.electronAPI?.getPlatform() === 'macos' && (
            <WineBottlesCard isOpen={isSettingsModalOpen} />
          )}
          <LbkSteamShortcutCard />
          <DataResetActions />
          {import.meta.env.DEV && <DevToolsSection />}
          <UnlockTranslationCard />
          <SettingsActionCard
            icon={<SparklesIcon size={20} className="text-text-dark" />}
            iconClassName="bg-linear-to-br/srgb from-color-main to-color-accent"
            title={t('settings.changelog.title')}
            description={t('settings.changelog.description', { version: APP_VERSION })}
            onClick={() => useChangelogStore.getState().openModal()}
          />
          <LegalLinks
            onOpenTerms={() => setIsTermsModalOpen(true)}
            onOpenPrivacy={() => setIsPrivacyModalOpen(true)}
          />
          <CreditsSection />
        </div>
      </Modal>
      <TermsOfServiceModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
      />
      <PrivacyPolicyModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
      <SendLogsModal
        isOpen={isSendLogsModalOpen}
        onClose={() => setIsSendLogsModalOpen(false)}
      />
    </>
  );
}
