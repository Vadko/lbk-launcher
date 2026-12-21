import { A } from '@mobily/ts-belt';
import { MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReviewResult } from '@/shared/game-reviews-api-types';
import type {
  RequestStats,
  TranslationRequestsAPI,
  TranslationRequestsPage,
} from '@/shared/translation-requests-types';
import {
  likedRequestsQuery,
  refreshTranslationRequests,
  requestLikeOptions,
  requestStatsQuery,
  translationRequestsQuery,
} from './translationRequests';

const LIST = { search: '', stage: null, sort: 'popular', page: 1, limit: 8 } as const;
const PAGE: TranslationRequestsPage = { items: [], total: 0 };
const STATS: RequestStats = { active: 1, raised: 0, done: 0 };

const ok = <T>(data: T): ReviewResult<T> => ({ ok: true, data });
const unreachable = {
  ok: false,
  failure: { code: 'unreachable', kind: 'retry' },
} as const;

const api = {
  fetchTranslationRequests: vi.fn<TranslationRequestsAPI['fetchTranslationRequests']>(),
  fetchRequestStats: vi.fn<TranslationRequestsAPI['fetchRequestStats']>(),
  fetchLikedRequestIds: vi.fn<TranslationRequestsAPI['fetchLikedRequestIds']>(),
  setRequestLike: vi.fn<TranslationRequestsAPI['setRequestLike']>(),
};
vi.stubGlobal('window', { electronAPI: api });

// Each test gets a client of its own, with the three queries watched as the page does
function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const observers = [
    new QueryObserver(queryClient, translationRequestsQuery(LIST)),
    new QueryObserver(queryClient, requestStatsQuery),
    new QueryObserver(queryClient, likedRequestsQuery),
  ];
  const stops = A.map(observers, (observer) => observer.subscribe(() => undefined));
  return {
    queryClient,
    statuses: () => A.map(observers, (observer) => observer.getCurrentResult().status),
    stop: () => A.forEach(stops, (stop) => stop()),
  };
}

beforeEach(() => {
  api.fetchTranslationRequests.mockReset().mockResolvedValue(ok(PAGE));
  api.fetchRequestStats.mockReset().mockResolvedValue(ok(STATS));
  api.fetchLikedRequestIds.mockReset().mockResolvedValue(ok(['r1']));
  api.setRequestLike.mockReset().mockResolvedValue(ok(null));
});

describe('refreshTranslationRequests', () => {
  it('brings back the stats and the votes with the list', async () => {
    api.fetchTranslationRequests.mockResolvedValueOnce(unreachable);
    api.fetchRequestStats.mockResolvedValueOnce(unreachable);
    api.fetchLikedRequestIds.mockResolvedValueOnce(unreachable);
    const { queryClient, statuses, stop } = setup();
    await vi.waitFor(() => expect(statuses()).toEqual(['error', 'error', 'error']));

    refreshTranslationRequests(queryClient);

    await vi.waitFor(() => expect(statuses()).toEqual(['success', 'success', 'success']));
    stop();
  });
});

it.each([
  ['the list', translationRequestsQuery(LIST)],
  ['the stats', requestStatsQuery],
  ['the votes', likedRequestsQuery],
])('reads %s again once the network is back', (_label, { refetchOnReconnect }) => {
  expect(refetchOnReconnect).toBe(true);
});

describe('requestLikeOptions', () => {
  const vote = (queryClient: QueryClient) =>
    new MutationObserver(queryClient, requestLikeOptions(queryClient)).mutate({
      requestId: 'r1',
      liked: true,
      votes: 1,
    });

  it('stays pending until the list and the votes are read again', async () => {
    const { queryClient, statuses, stop } = setup();
    await vi.waitFor(() => expect(statuses()).toEqual(['success', 'success', 'success']));
    const list = Promise.withResolvers<ReviewResult<TranslationRequestsPage>>();
    api.fetchTranslationRequests.mockReturnValueOnce(list.promise);

    const voted = vote(queryClient);
    await vi.waitFor(() => expect(api.fetchTranslationRequests).toHaveBeenCalledTimes(2));
    expect(queryClient.isMutating()).toBe(1);

    list.resolve(ok(PAGE));
    await voted;
    expect(queryClient.isMutating()).toBe(0);
    expect(api.fetchLikedRequestIds).toHaveBeenCalledTimes(2);
    stop();
  });

  it('fails with the reason and still reads the server again', async () => {
    const { queryClient, statuses, stop } = setup();
    await vi.waitFor(() => expect(statuses()).toEqual(['success', 'success', 'success']));
    api.setRequestLike.mockResolvedValue({
      ok: false,
      failure: { code: 'rate_limit', kind: 'retry' },
    });

    await expect(vote(queryClient)).rejects.toMatchObject({
      failure: { code: 'rate_limit' },
    });
    expect(api.fetchLikedRequestIds).toHaveBeenCalledTimes(2);
    expect(api.fetchTranslationRequests).toHaveBeenCalledTimes(2);
    stop();
  });
});
