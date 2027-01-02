import { describe, expect, it, vi } from 'vitest';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import { pickGameStream } from './pickGameStream';

const stream = (login: string, verified = false): TwitchStream => ({
  streamId: login,
  userLogin: login,
  userName: login,
  title: login,
  tags: [],
  thumbnailUrl: '',
  viewerCount: 1,
  verified,
  gameIds: ['g1'],
  game: { id: 'g1', name: 'Portal 2', isAdult: false, isAiOnly: false },
});

const DRAWS: Record<string, number> = { a: 0.9, b: 0.5, c: 0.1 };
const drawOf = (login: string) => DRAWS[login];

describe('pickGameStream', () => {
  it.each([
    ['nobody when no one streams', [], undefined],
    ['the only verified one over a lower draw', [stream('a', true), stream('c')], 'a'],
    [
      'the lowest draw among the verified',
      [stream('a', true), stream('b', true), stream('c')],
      'b',
    ],
    [
      'the lowest draw when none is verified',
      [stream('a'), stream('b'), stream('c')],
      'c',
    ],
  ])('picks %s', (_, streams, expected) => {
    expect(pickGameStream(streams, 0, drawOf)?.userLogin).toBe(expected);
  });

  it.each([
    ['keeps its pick until the round ends', 15 * 60_000 - 1, true],
    ['draws again once 15 minutes have passed', 15 * 60_000, false],
  ])('%s', async (_, updatedAt, isSame) => {
    vi.resetModules();
    const { pickGameStream: pick } = await import('./pickGameStream');
    const random = vi.spyOn(Math, 'random');
    [0.7, 0.2, 0.1, 0.8].forEach((draw) => random.mockReturnValueOnce(draw));
    const streams = [stream('first'), stream('second')];

    const before = pick(streams, 0)?.userLogin;
    const after = pick(streams, updatedAt)?.userLogin;
    random.mockRestore();

    expect(after === before).toBe(isSame);
  });
});
