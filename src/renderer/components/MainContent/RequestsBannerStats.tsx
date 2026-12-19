import { useQuery } from '@tanstack/react-query';
import { Trans } from 'react-i18next';
import { perLocale } from '@/shared/i18n/locale';
import { requestStatsQuery } from '../../queries/translationRequests';

const numberFormat = perLocale((locale) => new Intl.NumberFormat(locale));

export function RequestsBannerStats() {
  const { data: stats } = useQuery(requestStatsQuery);
  const format = numberFormat();

  // The line keeps its height before the stats, so the banner does not grow under the cursor
  return (
    <div className="flex min-h-5 flex-wrap gap-x-6 gap-y-1 text-sm text-text-main">
      {stats && (
        <>
          <span>
            <Trans
              i18nKey="translationRequestsBanner.activeRequests"
              count={stats.active}
              values={{ value: format.format(stats.active) }}
              components={{ value: <span className="font-bold text-color-main" /> }}
            />
          </span>
          <span>
            <Trans
              i18nKey="translationRequestsBanner.raised"
              values={{ amount: format.format(stats.raised) }}
              components={{ money: <span className="font-bold text-color-accent" /> }}
            />
          </span>
          <span>
            <Trans
              i18nKey="translationRequestsBanner.translated"
              values={{ value: format.format(stats.done) }}
              components={{ value: <span className="font-bold text-color-main" /> }}
            />
          </span>
        </>
      )}
    </div>
  );
}
