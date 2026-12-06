import { Gamepad } from 'lucide';
import { useActionPhase } from '@/renderer/hooks/useActionPhase';
import { useModalStore } from '@/renderer/store/useModalStore';
import { t } from '@/shared/i18n/i18n';
import { AppActionIcon } from '../ui/AppActionIcon';
import { SettingsActionCard } from './SettingsActionCard';
import { steamActionErrorMessage } from './steamActionErrorMessage';

export function LbkSteamShortcutCard() {
  const showModal = useModalStore((state) => state.showModal);
  const { phase, isPending, run } = useActionPhase();

  const handleAdd = async () => {
    if (isPending) {
      return;
    }
    try {
      const result = await run(() => window.electronAPI.addLbkLauncherToSteamLibrary(), {
        isSuccess: (r) => r.ok,
      });
      if (result.ok) {
        showModal({
          title: t('settings.lbkShortcut.addedTitle'),
          message: t('settings.lbkShortcut.addedMessage'),
          type: 'info',
        });
      } else {
        showModal({
          title: t('settings.lbkShortcut.failedTitle'),
          message: steamActionErrorMessage(
            result.reason,
            t('steamActionPurposes.addShortcut')
          ),
          type: 'error',
        });
      }
    } catch (error) {
      console.error('[Settings] Adding LBK to Steam library failed:', error);
      showModal({
        title: t('settings.lbkShortcut.errorTitle'),
        message: t('settings.lbkShortcut.errorMessage'),
        type: 'error',
      });
    }
  };

  return (
    <SettingsActionCard
      icon={
        <AppActionIcon
          phase={phase}
          icon={Gamepad}
          size={20}
          className="text-text-dark"
          inheritColor
        />
      }
      iconClassName="bg-linear-to-br/srgb from-color-accent to-color-main"
      title={t('settings.lbkShortcut.title')}
      description={t('settings.lbkShortcut.description')}
      onClick={handleAdd}
      isBusy={isPending}
    />
  );
}
