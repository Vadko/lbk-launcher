import type { TwitchStream } from '@/shared/twitch-streams-types';
import { shuffleStreams } from './shuffleStreams';

export function pickGameStream(
  streams: readonly TwitchStream[],
  updatedAt: number,
  drawOf?: (login: string, round: number) => number
): TwitchStream | undefined {
  return shuffleStreams(streams, updatedAt, drawOf).at(0);
}
