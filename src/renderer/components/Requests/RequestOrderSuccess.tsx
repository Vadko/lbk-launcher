import { CheckIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';

interface RequestOrderSuccessProps {
  gameName: string;
}

export function RequestOrderSuccess({ gameName }: RequestOrderSuccessProps) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex size-16 items-center justify-center rounded-full border border-color-main/60 bg-color-main/10">
        <CheckIcon size={28} className="text-color-main" />
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="font-head text-2xl font-bold text-text-main">
          {t('translationRequests.orderModal.successTitle')}
        </h2>
        <p className="text-sm text-text-muted">
          {t('translationRequests.orderModal.successText', { name: gameName })}
        </p>
      </div>
    </div>
  );
}
