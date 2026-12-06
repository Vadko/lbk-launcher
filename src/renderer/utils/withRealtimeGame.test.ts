import { describe, expect, it } from 'vitest';
import type { Game } from '@/shared/types';
import { type RealtimeGameFilters, withRealtimeGame } from './withRealtimeGame';

const game = (id: string, fields: Partial<Game> = {}) =>
  ({ id, name: `Game ${id}`, status: 'completed', approved: true, ...fields }) as Game;

const games = [game('a'), game('b'), game('c')];
const updatedB = game('b', { name: 'Renamed' });

describe('withRealtimeGame', () => {
  it.each<[string, Game, RealtimeGameFilters, Game[]]>([
    ['updates a listed game in place', updatedB, {}, [game('a'), updatedB, game('c')]],
    ['appends a new matching game', game('d'), {}, [...games, game('d')]],
    [
      'drops a listed game that stops matching a status',
      game('b', { status: 'planned' }),
      { selectedStatuses: ['completed'] },
      [game('a'), game('c')],
    ],
    [
      'drops a listed game that no longer matches the search',
      updatedB,
      { searchQuery: 'game' },
      [game('a'), game('c')],
    ],
    [
      'drops a listed game that lost its approval',
      game('b', { approved: false }),
      {},
      [game('a'), game('c')],
    ],
    [
      'updates a game in a library list',
      updatedB,
      { specialFilter: 'installed-games' },
      [game('a'), updatedB, game('c')],
    ],
    [
      'drops a library game that stops matching a status',
      game('b', { status: 'planned' }),
      { specialFilter: 'installed-games', selectedStatuses: ['completed'] },
      [game('a'), game('c')],
    ],
  ])('%s', (_, updated, filters, expected) => {
    expect(withRealtimeGame(games, updated, filters)).toEqual(expected);
  });

  it.each<[string, Game, RealtimeGameFilters]>([
    [
      'a new game outside the search',
      game('d', { name: 'Other' }),
      { searchQuery: 'zzz' },
    ],
    ['a new unapproved game', game('d', { approved: false }), {}],
    [
      'a new game under a library filter',
      game('d'),
      { specialFilter: 'available-in-steam' },
    ],
  ])('keeps the same list for %s', (_, updated, filters) => {
    expect(withRealtimeGame(games, updated, filters)).toBe(games);
  });
});
