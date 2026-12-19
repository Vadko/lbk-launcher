import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';

const numberFormat = perLocale((locale) => new Intl.NumberFormat(locale));

interface RequestFundingProps {
  raised: number;
  goal: number;
}

export function RequestFunding({ raised, goal }: RequestFundingProps) {
  const format = numberFormat();
  const amounts = t('translationRequests.funding', {
    raised: format.format(raised),
    goal: format.format(goal),
  });
  const percent = Math.min(100, Math.round((raised / goal) * 100));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-sm font-semibold">
        <span className="text-text-main">{amounts}</span>
        <span className="text-color-main">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={t('translationRequests.progress.fundraising')}
        aria-valuetext={amounts}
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
