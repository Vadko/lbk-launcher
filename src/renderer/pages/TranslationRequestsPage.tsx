import { useQuery } from '@tanstack/react-query';
import { ArrowUpDownIcon, SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import type { RequestsSort } from '@/shared/translation-requests-types';
import { RequestOrderModal } from '../components/Requests/RequestOrderModal';
import { RequestsList } from '../components/Requests/RequestsList';
import { RequestsOrderCta } from '../components/Requests/RequestsOrderCta';
import { RequestsStats } from '../components/Requests/RequestsStats';
import { REQUEST_ROW_STYLE } from '../components/Requests/requestRowStyle';
import {
  NEXT_SORT,
  REQUESTS_TABS,
  type RequestsTab,
  tabCount,
} from '../components/Requests/requestsView';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SlidingTabs } from '../components/ui/SlidingTabs';
import { useDebounce } from '../hooks/useDebounce';
import { requestStatsQuery } from '../queries/translationRequests';
import { useGamepadModeStore } from '../store/useGamepadModeStore';
import { useStore } from '../store/useStore';

export function TranslationRequestsPage() {
  const setSelectedGame = useStore((state) => state.setSelectedGame);
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);
  const { data: stats } = useQuery(requestStatsQuery);
  const [tab, setTab] = useState<RequestsTab>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<RequestsSort>('popular');
  const [orderOpen, setOrderOpen] = useState(false);
  // A new key per open, so the form starts empty and a sent request shows its result only once
  const [orderKey, setOrderKey] = useState(0);
  const search = useDebounce(query.trim(), 300);

  useEffect(() => {
    setSelectedGame(null);
  }, [setSelectedGame]);

  return (
    <div
      data-gamepad-main-content
      className={`flex-1 grid grid-cols-1 justify-items-center items-start px-8 ${isGamepadMode ? 'py-4' : ''} overflow-y-auto justify-center custom-scrollbar`}
    >
      <div className="main-page flex h-auto w-full max-w-[1564px] flex-col gap-8">
        <div className="grid gap-2">
          <h1 className="font-head text-4xl font-semibold text-text-main">
            {t('translationRequests.title')}
          </h1>
          <p className="text-text-muted">{t('translationRequests.subtitle')}</p>
        </div>

        <RequestsStats />

        <div className="@container flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Input
              type="search"
              aria-label={t('translationRequests.search')}
              value={query}
              onChange={setQuery}
              maxLength={200}
              placeholder={t('translationRequests.search')}
              icon={<SearchIcon size={18} className="text-text-muted" />}
              className="mr-auto w-70"
              data-gamepad-action
            />
            <Button
              variant="secondary_simple"
              width="narrow"
              icon={<ArrowUpDownIcon size={18} />}
              title={t('translationRequests.sortBy')}
              onClick={() => setSort(NEXT_SORT[sort])}
              className="min-h-14.5! px-5! py-2! text-sm! font-medium!"
              data-gamepad-action
            >
              {t(`translationRequests.sort.${sort}`)}
            </Button>
            <div role="group" aria-label={t('translationRequests.column.status')}>
              <SlidingTabs
                tabs={REQUESTS_TABS}
                active={tab}
                onChange={setTab}
                label={(id, isActive) => (
                  <span className="flex items-center gap-1.5">
                    {t(`translationRequests.tab.${id}`)}
                    <span className={isActive ? 'opacity-60' : 'text-text-muted'}>
                      {tabCount(id, stats)}
                    </span>
                  </span>
                )}
              />
            </div>
          </div>

          <div
            className={`${REQUEST_ROW_STYLE} hidden border border-transparent px-4 text-xs font-semibold text-text-muted @4xl:grid`}
          >
            <span>{t('translationRequests.column.game')}</span>
            <span>{t('translationRequests.column.status')}</span>
            <span>{t('translationRequests.column.progress')}</span>
            <span>{t('translationRequests.column.votes')}</span>
          </div>

          <RequestsList search={search} stage={tab === 'all' ? null : tab} sort={sort} />
        </div>

        <RequestsOrderCta
          onOrder={() => {
            setOrderKey((key) => key + 1);
            setOrderOpen(true);
          }}
        />
        <RequestOrderModal
          key={orderKey}
          isOpen={orderOpen}
          onClose={() => setOrderOpen(false)}
        />
      </div>
    </div>
  );
}
