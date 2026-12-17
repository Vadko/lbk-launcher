import type {
  RequestStage,
  RequestStats,
  RequestsSort,
} from '@/shared/translation-requests-types';

export type RequestsTab = 'all' | RequestStage;

export const REQUESTS_TABS: readonly RequestsTab[] = [
  'all',
  'fundraising',
  'queued',
  'in_progress',
  'done',
];

export const NEXT_SORT: Record<RequestsSort, RequestsSort> = {
  popular: 'newest',
  newest: 'popular',
};

// Undefined while the stats have not said it, so the tab shows no number
export function tabCount(
  tab: RequestsTab,
  stats: RequestStats | undefined
): number | undefined {
  if (!stats) {
    return undefined;
  }
  return tab === 'all' ? stats.active + stats.done : stats.stages?.[tab];
}
