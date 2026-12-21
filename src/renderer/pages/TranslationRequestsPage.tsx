import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import type { RequestsSort } from '@/shared/translation-requests-types';
import { PageScroll } from '../components/Layout/PageScroll';
import { RequestOrderModal } from '../components/Requests/RequestOrderModal';
import { RequestsColumnHeader } from '../components/Requests/RequestsColumnHeader';
import { RequestsList } from '../components/Requests/RequestsList';
import { RequestsOrderCta } from '../components/Requests/RequestsOrderCta';
import { RequestsStats } from '../components/Requests/RequestsStats';
import { RequestsToolbar } from '../components/Requests/RequestsToolbar';
import type { RequestsTab } from '../components/Requests/requestsView';
import { useClearSelectedGame } from '../hooks/useClearSelectedGame';
import { useDebounce } from '../hooks/useDebounce';

export function TranslationRequestsPage() {
  useClearSelectedGame();
  const [tab, setTab] = useState<RequestsTab>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<RequestsSort>('popular');
  const [page, setPage] = useState(1);
  const [orderOpen, setOrderOpen] = useState(false);
  // A new key per open, so the form starts empty and a sent request shows its result only once
  const [orderKey, setOrderKey] = useState(0);
  const search = useDebounce(query.trim(), 300);

  // A new search, stage or order starts on the first page
  const changeQuery = (next: string) => {
    setQuery(next);
    setPage(1);
  };
  const changeSort = (next: RequestsSort) => {
    setSort(next);
    setPage(1);
  };
  const changeTab = (next: RequestsTab) => {
    setTab(next);
    setPage(1);
  };

  return (
    <PageScroll>
      <div className="main-page flex h-auto w-full max-w-[1564px] flex-col gap-8">
        <div className="grid gap-2">
          <h1 className="font-head text-4xl font-semibold text-text-main">
            {t('translationRequests.title')}
          </h1>
          <p className="text-text-muted">{t('translationRequests.subtitle')}</p>
        </div>

        <RequestsStats />

        <div className="@container flex flex-col gap-4">
          <RequestsToolbar
            query={query}
            onQueryChange={changeQuery}
            sort={sort}
            onSortChange={changeSort}
            tab={tab}
            onTabChange={changeTab}
          />
          <RequestsColumnHeader />
          <RequestsList
            search={search}
            stage={tab === 'all' ? null : tab}
            sort={sort}
            page={page}
            onPageChange={setPage}
          />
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
    </PageScroll>
  );
}
