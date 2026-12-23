import { describe, expect, it } from 'vitest';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import {
  filterStreams,
  liveGames,
  representativeGameId,
  sortStreams,
} from './twitchStreamList';

const stream = (id: string, overrides: Partial<TwitchStream> = {}): TwitchStream => ({
  streamId: id,
  userLogin: `login_${id}`,
  userName: `Login ${id}`,
  title: `Stream ${id}`,
  language: 'uk',
  tags: [],
  thumbnailUrl: 'https://example.com/{width}x{height}.jpg',
  viewerCount: 1,
  startedAt: '2026-12-20T11:00:00Z',
  verified: false,
  gameIds: ['g1'],
  game: { id: 'g1', name: 'Portal 2', isAdult: false },
  ...overrides,
});

const ids = (streams: TwitchStream[]) => streams.map((item) => item.streamId);

describe('sortStreams', () => {
  it('puts verified streamers first, then the most watched', () => {
    const streams = [
      stream('small', { viewerCount: 2 }),
      stream('verified', { viewerCount: 1, verified: true }),
      stream('big', { viewerCount: 900 }),
      stream('tie', { viewerCount: 900 }),
    ];

    expect(ids(sortStreams(streams))).toEqual(['verified', 'big', 'tie', 'small']);
  });
});

describe('filterStreams', () => {
  const streams = [
    stream('a', { verified: true }),
    stream('b', {
      gameIds: ['g2'],
      game: { id: 'g2', name: 'Half-Life', isAdult: false },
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
    const halfLife = { id: 'g2', name: 'Half-Life', isAdult: false };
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
