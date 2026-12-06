import { Library } from 'lucide';
import { useActionPhase } from '@/renderer/hooks/useActionPhase';
import { useModalStore } from '@/renderer/store/useModalStore';
import { t } from '@/shared/i18n/i18n';
import { AppActionIcon } from '../ui/AppActionIcon';
import { SettingsActionCard } from './SettingsActionCard';
import { steamActionErrorMessage } from './steamActionErrorMessage';

export function SteamCollectionSyncCard() {
  const showModal = useModalStore((state) => state.showModal);
  const { phase, isPending, run } = useActionPhase();

  const handleSync = async () => {
    if (isPending) {
      return;
    }
    try {
      const result = await run(() => window.electronAPI.syncSteamTranslatedCollection(), {
        isSuccess: (r) => r.ok,
      });
      if (result.ok) {
        showModal({
          title: t('settings.collection.updatedTitle'),
          message:
            result.total === 0
              ? t('settings.collection.updatedEmpty')
              : t('settings.collection.updated', { count: result.total }),
          type: 'info',
        });
      } else {
        showModal({
          title: t('settings.collection.failedTitle'),
          message: steamActionErrorMessage(
            result.reason,
            t('steamActionPurposes.manageCollections')
          ),
          type: 'error',
        });
      }
    } catch (error) {
      console.error('[Settings] Steam collection sync failed:', error);
      showModal({
        title: t('settings.collection.failedTitle'),
        message: t('settings.unexpectedError'),
        type: 'error',
      });
    }
  };

  return (
    <SettingsActionCard
      icon={
        <AppActionIcon
          phase={phase}
          icon={Library}
          size={20}
          className="text-text-dark"
          inheritColor
        />
      }
      iconClassName="bg-linear-to-br/srgb from-color-main to-color-mixed"
      title={t('settings.collection.title')}
      description={t('settings.collection.description')}
      onClick={handleSync}
      isBusy={isPending}
    />
  );
}
