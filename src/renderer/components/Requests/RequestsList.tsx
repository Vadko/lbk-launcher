import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import type { RequestStage, RequestsSort } from '@/shared/translation-requests-types';
import {
  refreshTranslationRequests,
  translationRequestsQuery,
} from '../../queries/translationRequests';
import { useRequestVotes } from '../../queries/useRequestVotes';
import { Button } from '../ui/Button';
import { Loader } from '../ui/Loader';
import { Pagination } from '../ui/Pagination';
import { RequestRow } from './RequestRow';

const PAGE_SIZE = 8;

interface RequestsListProps {
  search: string;
  stage: RequestStage | null;
  sort: RequestsSort;
}

export function RequestsList({ search, stage, sort }: RequestsListProps) {
  // The page belongs to its view, so a new search, stage or order starts on the first one
  const view = JSON.stringify([search, stage, sort]);
  const [opened, setOpened] = useState({ view, page: 1 });
  if (opened.view !== view) {
    setOpened({ view, page: 1 });
  }
  const page = opened.view === view ? opened.page : 1;
  const setPage = (next: number) => setOpened({ view, page: next });
  const queryClient = useQueryClient();
  const { data, isPlaceholderData, isFetching } = useQuery(
    translationRequestsQuery({ search, stage, sort, page, limit: PAGE_SIZE })
  );
  const { voteOf, toggleVote } = useRequestVotes();

  if (!data) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        {isFetching ? (
          <div role="status" aria-label={t('translationRequests.loading')}>
            <Loader size="md" />
          </div>
        ) : (
          <>
            <p role="alert" className="text-center text-text-muted">
              {t('translationRequests.loadFailed')}
            </p>
            <Button
              variant="secondary_simple"
              width="narrow"
              onClick={() => refreshTranslationRequests(queryClient)}
              data-gamepad-action
            >
              {t('translationRequests.retry')}
            </Button>
          </>
        )}
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  // Requests left the list since: the last page it still has
  if (!isPlaceholderData && page > pageCount) {
    setPage(pageCount);
  }

  return (
    <>
      <ul
        aria-label={t('translationRequests.title')}
        aria-busy={isPlaceholderData}
        className="flex flex-col gap-3 transition-opacity aria-busy:opacity-60"
      >
        {data.items.map((request) => {
          const { isVoted, votes, failure } = voteOf(request);
          return (
            <RequestRow
              key={request.id}
              request={request}
              votes={votes}
              isVoted={isVoted}
              voteFailure={failure}
              onToggleVote={() => toggleVote(request)}
            />
          );
        })}
      </ul>

      {data.total === 0 && (
        <p role="status" className="py-12 text-center text-text-muted">
          {t('translationRequests.empty')}
        </p>
      )}

      {pageCount > 1 && (
        <Pagination
          page={Math.min(page, pageCount)}
          pageCount={pageCount}
          onChange={setPage}
          label={t('translationRequests.pages')}
        />
      )}
    </>
  );
}
