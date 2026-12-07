import { ArrowUpDownIcon, SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { t } from '@/shared/i18n/i18n';
import { ShareModal } from '../components/Modal/ShareModal';
import { MOCK_TRANSLATION_REQUESTS } from '../components/Requests/mockTranslationRequests';
import { RequestOrderModal } from '../components/Requests/RequestOrderModal';
import { RequestRow } from '../components/Requests/RequestRow';
import { RequestsOrderCta } from '../components/Requests/RequestsOrderCta';
import { RequestsStats } from '../components/Requests/RequestsStats';
import { REQUEST_ROW_STYLE } from '../components/Requests/requestRowStyle';
import {
  countByTab,
  REQUESTS_TABS,
  type RequestsSort,
  type RequestsTab,
  visibleRequests,
} from '../components/Requests/requestsView';
import {
  requestSiteUrl,
  type TranslationRequest,
} from '../components/Requests/translationRequest';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Pagination } from '../components/ui/Pagination';
import { SlidingTabs } from '../components/ui/SlidingTabs';
import { useGamepadModeStore } from '../store/useGamepadModeStore';
import { useStore } from '../store/useStore';

const PAGE_SIZE = 8;

export function TranslationRequestsPage() {
  const setSelectedGame = useStore((state) => state.setSelectedGame);
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<RequestsTab>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<RequestsSort>('votes');
  const [page, setPage] = useState(1);
  const [orderOpen, setOrderOpen] = useState(false);
  // A new key per open, so the form starts empty and a sent request shows its result only once
  const [orderKey, setOrderKey] = useState(0);
  const [votedIds, setVotedIds] = useState<ReadonlySet<number>>(new Set());
  const [sharing, setSharing] = useState<TranslationRequest | null>(null);

  useEffect(() => {
    setSelectedGame(null);
  }, [setSelectedGame]);

  // A shared link puts its game into the search once; the id stays in the URL, so it is applied per new id
  const linkedId = Number(searchParams.get('id'));
  const [appliedLinkId, setAppliedLinkId] = useState(0);
  if (linkedId !== appliedLinkId) {
    setAppliedLinkId(linkedId);
    const linked = MOCK_TRANSLATION_REQUESTS.find((request) => request.id === linkedId);
    if (linked) {
      setQuery(linked.name);
      setTab('all');
      setPage(1);
    }
  }

  const votesOf = (request: TranslationRequest) =>
    request.votes + (votedIds.has(request.id) ? 1 : 0);
  const toggleVote = (id: number) =>
    setVotedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });

  const counts = countByTab(MOCK_TRANSLATION_REQUESTS);
  const list = visibleRequests(MOCK_TRANSLATION_REQUESTS, { tab, query, sort, votesOf });
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const offset = (current - 1) * PAGE_SIZE;

  const changeTab = (next: RequestsTab) => {
    setTab(next);
    setPage(1);
  };
  const changeQuery = (next: string) => {
    setQuery(next);
    setPage(1);
  };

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
              onChange={changeQuery}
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
              onClick={() => setSort(sort === 'votes' ? 'newest' : 'votes')}
              className="min-h-14.5! px-5! py-2! text-sm! font-medium!"
              data-gamepad-action
            >
              {t(`translationRequests.sort.${sort}`)}
            </Button>
            <SlidingTabs
              tabs={REQUESTS_TABS}
              active={tab}
              onChange={changeTab}
              label={(id, isActive) => (
                <span className="flex items-center gap-1.5">
                  {t(`translationRequests.tab.${id}`)}
                  <span className={isActive ? 'opacity-60' : 'text-text-muted'}>
                    {counts[id]}
                  </span>
                </span>
              )}
            />
          </div>

          <div
            className={`${REQUEST_ROW_STYLE} hidden border border-transparent px-4 text-xs font-semibold text-text-muted @4xl:grid`}
          >
            <span>{t('translationRequests.column.game')}</span>
            <span>{t('translationRequests.column.status')}</span>
            <span>{t('translationRequests.column.progress')}</span>
            <span>{t('translationRequests.column.votes')}</span>
          </div>

          <div className="flex flex-col gap-3">
            {list.slice(offset, offset + PAGE_SIZE).map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                votes={votesOf(request)}
                isVoted={votedIds.has(request.id)}
                onToggleVote={() => toggleVote(request.id)}
                onShare={() => setSharing(request)}
              />
            ))}
          </div>

          {list.length === 0 && (
            <p className="py-12 text-center text-text-muted">
              {t('translationRequests.empty')}
            </p>
          )}

          {pageCount > 1 && (
            <Pagination
              page={current}
              pageCount={pageCount}
              onChange={setPage}
              label={t('translationRequests.pages')}
            />
          )}
        </div>

        <RequestsOrderCta
          onOrder={() => {
            setOrderKey((key) => key + 1);
            setOrderOpen(true);
          }}
        />
        <ShareModal
          isOpen={sharing !== null}
          onClose={() => setSharing(null)}
          url={sharing ? requestSiteUrl(sharing.id) : ''}
          text={sharing ? t('translationRequests.shareText', { game: sharing.name }) : ''}
          analytics={{ 'Game Name': sharing?.name ?? '', Source: 'translation-request' }}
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
