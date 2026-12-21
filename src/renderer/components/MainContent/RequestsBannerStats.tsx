import { useQuery } from '@tanstack/react-query';
import { Trans } from 'react-i18next';
import { formatNumber } from '@/shared/formatters';
import { requestStatsQuery } from '../../queries/translationRequests';

export function RequestsBannerStats() {
  const { data: stats } = useQuery(requestStatsQuery);

  // The line keeps its height before the stats, so the banner does not grow under the cursor
  return (
    <div className="flex min-h-5 flex-wrap gap-x-6 gap-y-1 text-sm text-text-main">
      {stats && (
        <>
          <span>
            <Trans
              i18nKey="translationRequestsBanner.activeRequests"
              count={stats.active}
              values={{ value: formatNumber(stats.active) }}
              components={{ value: <span className="font-bold text-color-main" /> }}
            />
          </span>
          <span>
            <Trans
              i18nKey="translationRequestsBanner.raised"
              values={{ amount: formatNumber(stats.raised) }}
              components={{ money: <span className="font-bold text-color-accent" /> }}
            />
          </span>
          <span>
            <Trans
              i18nKey="translationRequestsBanner.translated"
              values={{ value: formatNumber(stats.done) }}
              components={{ value: <span className="font-bold text-color-main" /> }}
            />
          </span>
        </>
      )}
    </div>
  );
}
