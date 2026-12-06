import { SparklesIcon } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { APP_VERSION } from '../../constants/appVersion';
import { useChangelogStore } from '../../store/useChangelogStore';
import { useSettingsStore } from '../../store/useSettingsStore';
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
import { RecommendationsSetting } from './RecommendationsSetting';
import { SettingsActionCard } from './SettingsActionCard';
import { SteamBridgeStatusCard } from './SteamBridgeStatusCard';
import { SteamCefSetting } from './SteamCefSetting';
import { SteamCollectionSyncCard } from './SteamCollectionSyncCard';
import { StoreSettingItem } from './StoreSettingItem';
import { UnlockTranslationCard } from './UnlockTranslationCard';
import { WineBottlesCard } from './WineBottlesCard';

export function SettingsModal() {
  const isSettingsModalOpen = useSettingsStore((state) => state.isSettingsModalOpen);
  const closeSettingsModal = useSettingsStore((state) => state.closeSettingsModal);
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
          <StoreSettingItem setting="backup" />
          <SteamCefSetting />
          <SteamBridgeStatusCard isOpen={isSettingsModalOpen} />
          <StoreSettingItem setting="steamArtwork" />
          <StoreSettingItem setting="adultGames" />
          <StoreSettingItem setting="aiTranslations" />
          <RecommendationsSetting />
          <StoreSettingItem setting="notificationSounds" />
          <StoreSettingItem setting="uiSounds" />
          <StoreSettingItem setting="productAnalytics" />
          <StoreSettingItem setting="localizationAnalytics" />
          <StoreSettingItem setting="crashDiagnostics" />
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
