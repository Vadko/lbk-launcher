import { describe, expect, it } from 'vitest';
import { tabCount } from './requestsView';

const STATS = {
  active: 5,
  raised: 0,
  done: 3,
  stages: { queued: 2, fundraising: 1, in_progress: 2, done: 3 },
};

describe('tabCount', () => {
  it.each([
    ['all', 8],
    ['queued', 2],
    ['done', 3],
  ] as const)('%s', (tab, count) => {
    expect(tabCount(tab, STATS)).toBe(count);
  });

  it('knows no count of a stage before the stats, or from a server that sends none', () => {
    expect(tabCount('queued', undefined)).toBeUndefined();
    expect(tabCount('queued', { ...STATS, stages: undefined })).toBeUndefined();
  });

  it('counts all requests from the totals alone', () => {
    expect(tabCount('all', { ...STATS, stages: undefined })).toBe(8);
  });
});
