import { Trans } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import { useResource } from '../../hooks/useResource';
import { getGameImageUrl } from '../../utils/imageUrl';
import { MOCK_REQUEST_STATS } from '../Requests/mockTranslationRequests';
import { Button } from '../ui/Button';
import { RequestCoverColumn } from './RequestCoverColumn';

const COVER_COUNT = 6;
const LEFT_COLUMN_COVERS = 4;

const numberFormat = perLocale((locale) => new Intl.NumberFormat(locale));

export function TranslationRequestsBanner() {
  const navigate = useNavigate();
  const popular = useResource('popularGames');
  const covers = (popular.value ?? [])
    .filter((game) => !game.is_adult && game.capsule_path)
    .slice(0, COVER_COUNT)
    .map((game) => ({
      id: game.id,
      url: getGameImageUrl(game.capsule_path, game.updated_at),
    }));
  const format = numberFormat();

  return (
    <section className="glass-card-no-motion glass-card-gold @container overflow-hidden ">
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-48 w-16 rounded-full bg-color-mixed/60 blur-[86px]" />
      <div className="pointer-events-none absolute -bottom-16 left-16 h-20 w-88.75 rounded-full bg-[#f38e3b]/60 blur-[86px]" />
      <div className="absolute inset-y-0 left-5 flex gap-3.75">
        <div className="hidden @4xl:block">
          <RequestCoverColumn
            covers={covers.slice(0, LEFT_COLUMN_COVERS)}
            slots={LEFT_COLUMN_COVERS}
            className="-mt-27.5 gap-4.25"
          />
        </div>
        <RequestCoverColumn
          covers={covers.slice(LEFT_COLUMN_COVERS)}
          slots={COVER_COUNT - LEFT_COLUMN_COVERS}
          className="-mt-7 gap-5"
        />
      </div>
      <div className="relative flex flex-col justify-center gap-6 py-6 pr-6 pl-40.25 @4xl:flex-row @4xl:items-center @4xl:justify-between @4xl:gap-16 @4xl:pl-79">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h2 className="font-head text-[28px] font-bold leading-[1.2] text-text-main">
              {t('translationRequestsBanner.title')}
            </h2>
            <p className="text-base leading-[1.4] text-text-main">
              {t('translationRequestsBanner.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-text-main">
            <span>
              <Trans
                i18nKey="translationRequestsBanner.activeRequests"
                count={MOCK_REQUEST_STATS.activeRequests}
                values={{ value: format.format(MOCK_REQUEST_STATS.activeRequests) }}
                components={{ value: <span className="font-bold text-color-main" /> }}
              />
            </span>
            <span>
              <Trans
                i18nKey="translationRequestsBanner.raised"
                values={{ amount: format.format(MOCK_REQUEST_STATS.raised) }}
                components={{ money: <span className="font-bold text-color-accent" /> }}
              />
            </span>
            <span>
              <Trans
                i18nKey="translationRequestsBanner.translated"
                values={{ value: format.format(MOCK_REQUEST_STATS.translated) }}
                components={{ value: <span className="font-bold text-color-main" /> }}
              />
            </span>
          </div>
        </div>
        <Button
          variant="primary"
          className="w-64.5 max-w-full shrink-0 font-bold"
          data-gamepad-action
          onClick={() => navigate('/requests')}
        >
          {t('translationRequestsBanner.viewRequests')}
        </Button>
      </div>
    </section>
  );
}
