import { describe, expect, it } from 'vitest';
import type { TwitchStream } from '@/shared/twitch-streams-types';
import { shuffleStreams } from './shuffleStreams';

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

const DRAWS: Record<string, number> = { a: 0.9, b: 0.5, c: 0.1, d: 0.3 };
const logins = (streams: TwitchStream[]) => streams.map((item) => item.userLogin);

describe('shuffleStreams', () => {
  it('puts verified streamers first and orders each group by its draw', () => {
    const streams = [stream('a'), stream('b', true), stream('c'), stream('d', true)];

    const shuffled = shuffleStreams(streams, 0, (login) => DRAWS[login]);

    expect(logins(shuffled)).toEqual(['d', 'b', 'c', 'a']);
  });

  it('keeps the order of the others when a stream ends or starts', () => {
    const before = logins(
      shuffleStreams(
        ['a', 'b', 'c', 'd'].map((id) => stream(id)),
        0
      )
    );
    const after = logins(
      shuffleStreams(
        ['e', 'd', 'c', 'a'].map((id) => stream(id)),
        0
      )
    );

    expect(after.filter((login) => login !== 'e')).toEqual(
      before.filter((login) => login !== 'b')
    );
  });
});
