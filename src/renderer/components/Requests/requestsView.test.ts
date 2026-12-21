import { describe, expect, it } from 'vitest';
import { tabCount } from './requestsView';

const STATS = {
  active: 5,
  raised: 0,
  done: 3,
  stages: { queued: 2, fundraising: 1, in_progress: 2, done: 3 },
};

const NO_STAGES = { ...STATS, stages: undefined };

describe('tabCount', () => {
  it.each([
    ['all', 'all', STATS, 8],
    ['a stage', 'queued', STATS, 2],
    ['the done stage', 'done', STATS, 3],
    ['a stage before the stats', 'queued', undefined, undefined],
    ['a stage from a server that sends none', 'queued', NO_STAGES, undefined],
    ['all from the totals alone', 'all', NO_STAGES, 8],
  ] as const)('%s', (_label, tab, stats, count) => {
    expect(tabCount(tab, stats)).toBe(count);
  });
});
