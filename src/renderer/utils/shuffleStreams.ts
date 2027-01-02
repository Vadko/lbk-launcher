import { F } from '@mobily/ts-belt';
import type { TwitchStream } from '@/shared/twitch-streams-types';

const ROUND_MS = 15 * 60_000;

// Drawn once per streamer and round, so a refresh inside a round does not reshuffle the streams
const randomDraw = F.memoizeWithKey(
  (login: string, round: number) => `${round}:${login}`,
  (_login: string, _round: number) => Math.random()
);

// Verified streamers first, each group in random order
export function shuffleStreams(
  streams: readonly TwitchStream[],
  at: number,
  drawOf: (login: string, round: number) => number = randomDraw
): TwitchStream[] {
  const round = Math.floor(at / ROUND_MS);
  return streams.toSorted(
    (a, b) =>
      Number(b.verified) - Number(a.verified) ||
      drawOf(a.userLogin, round) - drawOf(b.userLogin, round)
  );
}
