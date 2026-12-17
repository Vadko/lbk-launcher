import {
  keepPreviousData,
  mutationOptions,
  type QueryClient,
  queryOptions,
} from '@tanstack/react-query';
import type { ReviewFailure, ReviewResult } from '@/shared/game-reviews-api-types';
import type {
  SubmittedRequest,
  TranslationRequestInput,
  TranslationRequestsListInput,
} from '@/shared/translation-requests-types';
import type { RequestLikeClick } from '../components/Requests/requestVote';

const ONE_MINUTE = 60 * 1000;

const requestsKey = ['translation-requests'] as const;
const listsKey = [...requestsKey, 'list'] as const;
const likedKey = [...requestsKey, 'liked'] as const;

export const requestLikesKey = ['translation-request-likes'] as const;

export class TranslationRequestError extends Error {
  constructor(readonly failure: ReviewFailure) {
    super(failure.code);
  }
}

async function dataOf<T>(result: Promise<ReviewResult<T>>): Promise<T> {
  const answer = await result;
  if (!answer.ok) {
    throw new TranslationRequestError(answer.failure);
  }
  return answer.data;
}

// Main reports an unreachable server as a failure, which a paused query or mutation would hide
const ALWAYS = { networkMode: 'always' } as const;

// networkMode 'always' turns the refetch on reconnect off unless asked for
const READ = { ...ALWAYS, refetchOnReconnect: true } as const;

export const translationRequestsQuery = (input: TranslationRequestsListInput) =>
  queryOptions({
    ...READ,
    queryKey: [...listsKey, input],
    queryFn: () => dataOf(window.electronAPI.fetchTranslationRequests(input)),
    staleTime: ONE_MINUTE,
    placeholderData: keepPreviousData,
  });

export const requestStatsQuery = queryOptions({
  ...READ,
  queryKey: [...requestsKey, 'stats'],
  queryFn: () => dataOf(window.electronAPI.fetchRequestStats()),
  staleTime: ONE_MINUTE,
});

export const likedRequestsQuery = queryOptions({
  ...READ,
  queryKey: likedKey,
  queryFn: () => dataOf(window.electronAPI.fetchLikedRequestIds()),
});

// The stats and the votes too: what failed the list has most likely failed them
export function refreshTranslationRequests(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: requestsKey });
}

export const requestLikeOptions = (queryClient: QueryClient) =>
  mutationOptions<null, TranslationRequestError, RequestLikeClick>({
    ...ALWAYS,
    mutationKey: requestLikesKey,
    // One at a time, so a like and its undo reach the server in the order of the clicks
    scope: { id: 'translation-request-likes' },
    mutationFn: ({ requestId, liked }) =>
      dataOf(window.electronAPI.setRequestLike({ requestId, liked })),
    // Awaited, so the click shows until the list that replaces it is here
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: likedKey }),
        queryClient.invalidateQueries({ queryKey: listsKey }),
      ]),
  });

export const submitRequestOptions = mutationOptions<
  SubmittedRequest,
  TranslationRequestError,
  TranslationRequestInput
>({
  ...ALWAYS,
  mutationFn: (input) => dataOf(window.electronAPI.submitTranslationRequest(input)),
});
