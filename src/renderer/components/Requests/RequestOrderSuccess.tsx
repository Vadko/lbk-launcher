import { CheckIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import type { SubmittedRequest } from '@/shared/translation-requests-types';

interface RequestOrderSuccessProps {
  gameName: string;
  request: SubmittedRequest;
}

export function RequestOrderSuccess({ gameName, request }: RequestOrderSuccessProps) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="flex size-16 items-center justify-center rounded-full border border-color-main/60 bg-color-main/10">
        <CheckIcon size={28} className="text-color-main" />
      </div>
      <div role="alert" className="flex flex-col gap-3">
        <h2 className="font-head text-2xl font-bold text-text-main">
          {t('translationRequests.orderModal.successTitle')}
        </h2>
        <p className="text-sm text-text-muted">
          {t('translationRequests.orderModal.successText', {
            context: request.published ? 'joined' : 'new',
            name: gameName,
            number: request.number,
          })}
        </p>
      </div>
    </div>
  );
}
