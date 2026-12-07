import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import { MOCK_REQUEST_STATS } from './mockTranslationRequests';

const numberFormat = perLocale((locale) => new Intl.NumberFormat(locale));

const VALUE =
  'bg-linear-to-r/srgb from-color-main to-color-accent whitespace-nowrap bg-clip-text font-head text-3xl font-black leading-none text-transparent @3xl:text-5xl';

export function RequestsStats() {
  const format = numberFormat();
  const cards = [
    {
      id: 'active',
      value: format.format(MOCK_REQUEST_STATS.activeRequests),
      label: t('translationRequests.stats.active'),
    },
    {
      id: 'raised',
      value: t('translationRequests.stats.raisedValue', {
        amount: format.format(MOCK_REQUEST_STATS.raised),
      }),
      label: t('translationRequests.stats.raised'),
    },
    {
      id: 'translated',
      value: format.format(MOCK_REQUEST_STATS.translated),
      label: t('translationRequests.stats.translated'),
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
