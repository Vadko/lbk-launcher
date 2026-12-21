import { describe, expect, it } from 'vitest';
import { groupsWithUpdatesFirst } from './groupsWithUpdatesFirst';

const group = (key: string, ...ids: string[]) => ({
  key,
  translations: ids.map((id) => ({ id })),
});

const keysOf = (groups: { key: string }[]) => groups.map((g) => g.key);

describe('groupsWithUpdatesFirst', () => {
  it.each([
    ['no updates keeps the order', [], ['a', 'b', 'c']],
    ['an update moves its group to the top', ['c1'], ['c', 'a', 'b']],
    ['several updates keep their sort order', ['c1', 'a1'], ['a', 'c', 'b']],
    ['any translation of a group counts', ['b2'], ['b', 'a', 'c']],
    ['every group updated keeps the order', ['a1', 'b1', 'c1'], ['a', 'b', 'c']],
  ])('%s', (_label, updated, expected) => {
    const groups = [group('a', 'a1'), group('b', 'b1', 'b2'), group('c', 'c1')];

    expect(keysOf(groupsWithUpdatesFirst(groups, new Set(updated)))).toEqual(expected);
  });
});
