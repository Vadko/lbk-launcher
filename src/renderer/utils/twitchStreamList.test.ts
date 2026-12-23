import { describe, expect, it } from 'vitest';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import {
  filterStreams,
  liveGames,
  representativeGameId,
  sortStreams,
  streamTags,
  withSelectedTags,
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
  game: { id: 'g1', name: 'Portal 2', thumbnailPath: null, updatedAt: null },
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
    stream('a', { tags: ['Ukrainian', 'Horror'], verified: true }),
    stream('b', {
      tags: ['ukrainian'],
      gameIds: ['g2'],
      game: { id: 'g2', name: 'Half-Life', thumbnailPath: null, updatedAt: null },
    }),
    stream('c', { tags: [] }),
  ];

  it.each([
    ['no filter', { gameId: null, tags: [], verifiedOnly: false }, ['a', 'b', 'c']],
    [
      'a game, by any of its translations',
      { gameId: 'g2', tags: [], verifiedOnly: false },
      ['b'],
    ],
    [
      'a tag in another case',
      { gameId: null, tags: ['UKRAINIAN'], verifiedOnly: false },
      ['a', 'b'],
    ],
    [
      'every selected tag',
      { gameId: null, tags: ['Ukrainian', 'Horror'], verifiedOnly: false },
      ['a'],
    ],
    ['verified only', { gameId: null, tags: [], verifiedOnly: true }, ['a']],
  ])('keeps the streams matching %s', (_, filter, expected) => {
    expect(ids(filterStreams(streams, filter))).toEqual(expected);
  });
});

describe('streamTags', () => {
  it('lists the tags streams share, whatever their case, most used first', () => {
    const streams = [
      stream('a', { tags: ['Horror', 'Ukrainian', 'Solo'] }),
      stream('b', { tags: ['ukrainian', 'Coop'] }),
      stream('c', { tags: ['UKRAINIAN', 'horror', 'coop'] }),
    ];

    expect(streamTags(streams)).toEqual(['Ukrainian', 'Coop', 'Horror']);
  });

  it('counts a tag once per stream', () => {
    expect(streamTags([stream('a', { tags: ['Solo', 'solo'] })])).toEqual([]);
  });

  it('stops at twelve', () => {
    const tags = Array.from({ length: 20 }, (_, index) => `tag${index}`);

    expect(streamTags([stream('a', { tags }), stream('b', { tags })])).toHaveLength(12);
  });
});

describe('withSelectedTags', () => {
  it.each([
    ['nothing selected', [], ['Horror', 'Coop']],
    ['a selected shared tag', ['Coop'], ['Horror', 'Coop']],
    ['a selected tag no longer shared', ['Solo'], ['Horror', 'Coop', 'Solo']],
    ['a selected tag now in another case', ['coop'], ['Horror', 'coop']],
  ])('lists the chips with %s', (_, selected, expected) => {
    expect(withSelectedTags(['Horror', 'Coop'], selected)).toEqual(expected);
  });
});

describe('liveGames', () => {
  it('lists each live game once, by name', () => {
    const halfLife = {
      id: 'g2',
      name: 'Half-Life',
      thumbnailPath: null,
      updatedAt: null,
    };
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
