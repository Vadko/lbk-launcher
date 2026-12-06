import { LockOpen } from 'lucide';
import { useRef } from 'react';
import { useActionPhase } from '@/renderer/hooks/useActionPhase';
import { t } from '@/shared/i18n/i18n';
import { AppActionIcon } from '../ui/AppActionIcon';
import { Button } from '../ui/Button';

export function UnlockTranslationCard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const { phase, isPending, run } = useActionPhase();

  const handleUnlock = async () => {
    const translationId = inputRef.current?.value;
    if (!translationId || isPending) {
      return;
    }
    try {
      const success = await run(
        () => window.electronAPI.setGameVisibility(translationId, false),
        { isSuccess: (ok) => ok }
      );
      if (success && inputRef.current) {
        inputRef.current.value = '';
      }
    } catch (error) {
      console.error('[Settings] Unlocking hidden translation failed:', error);
    }
  };

  return (
    <div className="flex flex-col gap-2 p-4 rounded-xl bg-glass border border-border">
      <h4 className="text-sm font-semibold text-text-main">
        {t('settings.unlock.title')}
      </h4>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder={t('settings.unlock.placeholder')}
          className={`flex-1 bg-glass border border-border rounded-lg px-3 py-2 text-sm text-text-main focus:outline-hidden focus:border-color-accent transition-colors duration-200 ${
            phase === 'done'
              ? 'border-color-main!'
              : phase === 'error'
                ? 'border-red-400!'
                : ''
          }`}
          ref={inputRef}
        />
        <Button
          onClick={handleUnlock}
          aria-busy={isPending}
          variant="secondary"
          className="shrink-0 aria-busy:opacity-60 aria-busy:cursor-wait"
          icon={<AppActionIcon phase={phase} icon={LockOpen} size={16} />}
        >
          {t('settings.unlock.action')}
        </Button>
      </div>
    </div>
  );
}
