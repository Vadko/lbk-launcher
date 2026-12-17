import { useQuery } from '@tanstack/react-query';
import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import { requestStatsQuery } from '../../queries/translationRequests';

const numberFormat = perLocale((locale) => new Intl.NumberFormat(locale));

const UNKNOWN = '—';

const VALUE =
  'bg-linear-to-r/srgb from-color-main to-color-accent whitespace-nowrap bg-clip-text font-head text-3xl font-black leading-none text-transparent @3xl:text-5xl';

export function RequestsStats() {
  const { data: stats } = useQuery(requestStatsQuery);
  const format = numberFormat();
  const cards = [
    {
      id: 'active',
      value: stats ? format.format(stats.active) : UNKNOWN,
      label: t('translationRequests.stats.active', { count: stats?.active ?? 0 }),
    },
    {
      id: 'raised',
      value: stats
        ? t('translationRequests.stats.raisedValue', {
            amount: format.format(stats.raised),
          })
        : UNKNOWN,
      label: t('translationRequests.stats.raised'),
    },
    {
      id: 'translated',
      value: stats ? format.format(stats.done) : UNKNOWN,
      label: t('translationRequests.stats.translated', { count: stats?.done ?? 0 }),
    },
  ];

  return (
    <div className="@container">
      <div className="grid grid-cols-3 gap-4 @3xl:gap-6">
        {cards.map((card) => (
          <div
            key={card.id}
            className="glass-card-no-motion flex flex-col items-center justify-center gap-3 px-4! py-6! text-center @3xl:px-6! @3xl:py-8!"
          >
            <span className={VALUE}>{card.value}</span>
            <span className="text-sm text-text-muted">{card.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
