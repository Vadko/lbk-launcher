import { FolderOpen } from 'lucide';
import { useActionPhase } from '@/renderer/hooks/useActionPhase';
import { t } from '@/shared/i18n/i18n';
import { AppActionIcon } from '../ui/AppActionIcon';
import { Button } from '../ui/Button';

interface LogsCardProps {
  onSendLogs: () => void;
}

export function LogsCard({ onSendLogs }: LogsCardProps) {
  const { phase, isPending, run } = useActionPhase();

  const handleOpenLogsFolder = async () => {
    if (isPending) {
      return;
    }
    try {
      const result = await run(() => window.loggerAPI.openLogsFolder(), {
        isSuccess: (r) => r.success,
      });
      if (!result.success) {
        console.error('[Settings] Opening logs folder failed:', result.error);
      }
    } catch (error) {
      console.error('[Settings] Opening logs folder failed:', error);
    }
  };

  return (
    <div className="flex gap-2 p-4 rounded-xl bg-glass border border-border">
      <div className="flex flex-1 gap-3 items-center">
        <div className="w-10 h-10 rounded-lg bg-linear-to-br/srgb from-yellow-500 to-orange-500 flex items-center justify-center shrink-0">
          <AppActionIcon
            phase={phase}
            icon={FolderOpen}
            size={20}
            className="text-text-dark"
            inheritColor
          />
        </div>
        <div className="flex-1 text-left">
          <h4 className="text-sm font-semibold text-text-main">
            {t('settings.logs.title')}
          </h4>
          <p className="text-xs text-text-muted">{t('settings.logs.description')}</p>
        </div>
      </div>
      <Button
        variant="secondary"
        onClick={handleOpenLogsFolder}
        aria-busy={isPending}
        className="aria-busy:opacity-60 aria-busy:cursor-wait"
      >
        {t('settings.logs.open')}
      </Button>
      <Button
        onClick={onSendLogs}
        variant="secondary"
        className="shrink-0 border-color-accent! text-color-accent!"
      >
        {t('settings.logs.send')}
      </Button>
    </div>
  );
}
