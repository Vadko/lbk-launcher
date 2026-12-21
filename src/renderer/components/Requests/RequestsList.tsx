import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { t } from '@/shared/i18n/i18n';
import type { RequestStage, RequestsSort } from '@/shared/translation-requests-types';
import { translationRequestsQuery } from '../../queries/translationRequests';
import { useRequestVotes } from '../../queries/useRequestVotes';
import { Pagination } from '../ui/Pagination';
import { RequestRow } from './RequestRow';
import { RequestsListStatus } from './RequestsListStatus';

const PAGE_SIZE = 8;

interface RequestsListProps {
  search: string;
  stage: RequestStage | null;
  sort: RequestsSort;
  page: number;
  onPageChange: (page: number) => void;
}

export function RequestsList({
  search,
  stage,
  sort,
  page,
  onPageChange,
}: RequestsListProps) {
  const { data, isPlaceholderData, isFetching } = useQuery(
    translationRequestsQuery({ search, stage, sort, page, limit: PAGE_SIZE })
  );
  const { voteOf, toggleVote } = useRequestVotes();
  const pageCount = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  // Requests left the list since: the last page it still has
  const isPastTheEnd = data !== undefined && !isPlaceholderData && page > pageCount;

  useEffect(() => {
    if (isPastTheEnd) {
      onPageChange(pageCount);
    }
  }, [isPastTheEnd, pageCount, onPageChange]);

  if (!data) {
    return <RequestsListStatus isFetching={isFetching} />;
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
          // Until the effect above moves back to the last page
          page={Math.min(page, pageCount)}
          pageCount={pageCount}
          onChange={onPageChange}
          label={t('translationRequests.pages')}
        />
      )}
    </>
  );
}
