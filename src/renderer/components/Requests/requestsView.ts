import type { TranslationRequest, TranslationRequestStatus } from './translationRequest';

export type RequestsTab = 'all' | TranslationRequestStatus;
export type RequestsSort = 'votes' | 'newest';

export const REQUESTS_TABS: readonly RequestsTab[] = [
  'all',
  'fundraising',
  'queued',
  'in-work',
];

interface RequestsViewParams {
  tab: RequestsTab;
  query: string;
  sort: RequestsSort;
  votesOf: (request: TranslationRequest) => number;
}

export function countByTab(
  requests: readonly TranslationRequest[]
): Record<RequestsTab, number> {
  const count = (status: TranslationRequestStatus) =>
    requests.filter((request) => request.status === status).length;
  return {
    all: requests.length,
    fundraising: count('fundraising'),
    queued: count('queued'),
    'in-work': count('in-work'),
  };
}

export function visibleRequests(
  requests: readonly TranslationRequest[],
  { tab, query, sort, votesOf }: RequestsViewParams
): TranslationRequest[] {
  const needle = query.trim().toLowerCase();
  const compare = {
    votes: (a: TranslationRequest, b: TranslationRequest) => votesOf(b) - votesOf(a),
    newest: (a: TranslationRequest, b: TranslationRequest) =>
      b.createdAt.localeCompare(a.createdAt),
  }[sort];
  return requests
    .filter((request) => tab === 'all' || request.status === tab)
    .filter((request) => !needle || request.name.toLowerCase().includes(needle))
    .toSorted(compare);
}
