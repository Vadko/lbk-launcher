import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import type { TranslationRequest } from './translationRequest';

const numberFormat = perLocale((locale) => new Intl.NumberFormat(locale));

interface RequestProgressCellProps {
  request: TranslationRequest;
}

export function RequestProgressCell({ request }: RequestProgressCellProps) {
  if (request.status === 'queued') {
    return (
      <p className="text-sm text-text-muted">
        {t('translationRequests.queuePosition', { position: request.queuePosition })}
      </p>
    );
  }
  if (request.status === 'in-work') {
    return (
      <p className="text-sm text-text-muted">
        {t('translationRequests.eta', { count: request.etaWeeks })}
      </p>
    );
  }
  const format = numberFormat();
  const percent = Math.min(100, Math.round((request.raised / request.goal) * 100));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-sm font-semibold">
        <span className="text-text-main">
          {t('translationRequests.funding', {
            raised: format.format(request.raised),
            goal: format.format(request.goal),
          })}
        </span>
        <span className="text-color-main">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-white/8"
      >
        <div
          className="h-full rounded-full bg-linear-to-r/srgb from-neon-green to-neon-green/40"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
