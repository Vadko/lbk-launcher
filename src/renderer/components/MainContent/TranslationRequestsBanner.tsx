import { A } from '@mobily/ts-belt';
import { useNavigate } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { useResource } from '../../hooks/useResource';
import { Button } from '../ui/Button';
import { bannerCovers } from './bannerCovers';
import { RequestCoverColumn } from './RequestCoverColumn';
import { RequestsBannerStats } from './RequestsBannerStats';

const COVER_COUNT = 6;
const LEFT_COLUMN_COVERS = 4;

export function TranslationRequestsBanner() {
  const navigate = useNavigate();
  const popular = useResource('popularGames');
  const covers = bannerCovers(popular.value ?? [], COVER_COUNT);

  return (
    <section className="glass-card-no-motion glass-card-gold @container relative overflow-hidden">
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-48 w-16 rounded-full bg-color-mixed/60 blur-[86px]" />
      <div className="pointer-events-none absolute -bottom-16 left-16 h-20 w-88.75 rounded-full bg-color-ember/60 blur-[86px]" />
      <div className="absolute inset-y-0 left-5 flex gap-3.75">
        <div className="hidden @4xl:block">
          <RequestCoverColumn
            covers={A.take(covers, LEFT_COLUMN_COVERS)}
            slots={LEFT_COLUMN_COVERS}
            className="-mt-27.5 gap-4.25"
          />
        </div>
        <RequestCoverColumn
          covers={A.drop(covers, LEFT_COLUMN_COVERS)}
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
          <RequestsBannerStats />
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
