import { describe, expect, it } from 'vitest';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import {
  filterStreams,
  liveGames,
  representativeGameId,
  withoutAiOnlyGames,
} from './twitchStreamList';

const stream = (id: string, overrides: Partial<TwitchStream> = {}): TwitchStream => ({
  streamId: id,
  userLogin: `login_${id}`,
  userName: `Login ${id}`,
  title: `Stream ${id}`,
  tags: [],
  thumbnailUrl: 'https://example.com/{width}x{height}.jpg',
  viewerCount: 1,
  verified: false,
  gameIds: ['g1'],
  game: { id: 'g1', name: 'Portal 2', isAdult: false, isAiOnly: false },
  ...overrides,
});

const ids = (streams: TwitchStream[]) => streams.map((item) => item.streamId);

describe('withoutAiOnlyGames', () => {
  const streams = [
    stream('human'),
    stream('ai', {
      gameIds: ['g2', 'g2b'],
      game: { id: 'g2', name: 'Half-Life', isAdult: false, isAiOnly: true },
    }),
  ];

  it.each([
    ['drops them', null, ['human']],
    ['keeps the one linked by any of its translations', 'g2b', ['human', 'ai']],
    ['drops them when another game is linked', 'g1', ['human']],
  ])('%s', (_, linkedGameId, expected) => {
    expect(ids(withoutAiOnlyGames(streams, linkedGameId))).toEqual(expected);
  });
});

describe('filterStreams', () => {
  const streams = [
    stream('a', { verified: true }),
    stream('b', {
      gameIds: ['g2'],
      game: { id: 'g2', name: 'Half-Life', isAdult: false, isAiOnly: false },
    }),
    stream('c'),
  ];

  it.each([
    ['no filter', { gameId: null, verifiedOnly: false }, ['a', 'b', 'c']],
    ['a game, by any of its translations', { gameId: 'g2', verifiedOnly: false }, ['b']],
    ['verified only', { gameId: null, verifiedOnly: true }, ['a']],
  ])('keeps the streams matching %s', (_, filter, expected) => {
    expect(ids(filterStreams(streams, filter))).toEqual(expected);
  });
});

describe('liveGames', () => {
  it('lists each live game once, by name', () => {
    const halfLife = { id: 'g2', name: 'Half-Life', isAdult: false, isAiOnly: false };
    const streams = [
      stream('a'),
      stream('b', { game: halfLife, gameIds: ['g2'] }),
      stream('c'),
    ];

    expect(liveGames(streams)).toEqual([
      { id: 'g2', name: 'Half-Life' },
      { id: 'g1', name: 'Portal 2' },
    ]);
  });
});

describe('representativeGameId', () => {
  const streams = [stream('a', { gameIds: ['g1', 'g1b'] })];

  it.each([
    ['no game picked', null, null],
    ['the listed translation itself', 'g1', 'g1'],
    ['another translation of the game', 'g1b', 'g1'],
    ['a game nobody streams', 'g9', null],
  ])('maps %s', (_, gameId, expected) => {
    expect(representativeGameId(streams, gameId)).toBe(expected);
  });
});
