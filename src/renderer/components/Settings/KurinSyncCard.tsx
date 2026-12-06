import { RefreshCw } from 'lucide';
import { useEffect, useRef } from 'react';
import { useActionPhase } from '@/renderer/hooks/useActionPhase';
import { useModalStore } from '@/renderer/store/useModalStore';
import { t } from '@/shared/i18n/i18n';
import { useSettingsStore } from '../../store/useSettingsStore';
import { AppActionIcon } from '../ui/AppActionIcon';
import { SettingsActionCard } from './SettingsActionCard';

function showKurinSyncResult(synced: string[]) {
  useModalStore.getState().showModal({
    title: t('settings.kurin.doneTitle'),
    message:
      synced.length > 0
        ? t('settings.kurin.synced', { count: synced.length, games: synced.join(', ') })
        : t('settings.kurin.none'),
    type: 'info',
  });
}

export function KurinSyncCard() {
  const showModal = useModalStore((state) => state.showModal);
  const closeSettingsModal = useSettingsStore((state) => state.closeSettingsModal);
  const { phase, isPending, isBusy, run } = useActionPhase();
  const syncResultRef = useRef<string[] | null>(null);

  const handleSync = async () => {
    if (isPending) {
      return;
    }
    syncResultRef.current = null;
    let syncedGameNames: string[];
    try {
      syncedGameNames = await run(() => window.electronAPI.syncKurinGames());
    } catch (error) {
      console.error('[Settings] Kurin sync failed:', error);
      showModal({
        title: t('settings.kurin.failedTitle'),
        message: t('settings.unexpectedError'),
        type: 'error',
      });
      return;
    }
    syncResultRef.current = syncedGameNames;
  };

  // The result shows once the done phase has played, closing Settings first
  useEffect(() => {
    const synced = syncResultRef.current;
    if (synced === null || isBusy) {
      return;
    }
    syncResultRef.current = null;
    closeSettingsModal();
    showKurinSyncResult(synced);
  }, [isBusy, closeSettingsModal]);

  // Settings closed before the done phase ended: show the result anyway
  useEffect(
    () => () => {
      const synced = syncResultRef.current;
      if (synced === null) {
        return;
      }
      syncResultRef.current = null;
      showKurinSyncResult(synced);
    },
    []
  );

  return (
    <SettingsActionCard
      icon={
        <AppActionIcon
          phase={phase}
          icon={RefreshCw}
          size={20}
          className="text-text-dark"
          inheritColor
        />
      }
      iconClassName="bg-color-main"
      title={t('settings.kurin.title')}
      description={t('settings.kurin.description')}
      onClick={handleSync}
      isBusy={isPending}
    />
  );
}
