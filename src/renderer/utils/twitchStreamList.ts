import type { TwitchStream } from '@/shared/twitch-streams-types';

interface TwitchStreamFilter {
  gameId: string | null;
  verifiedOnly: boolean;
}

export function sortStreams(streams: readonly TwitchStream[]): TwitchStream[] {
  return streams.toSorted(
    (a, b) =>
      Number(b.verified) - Number(a.verified) ||
      b.viewerCount - a.viewerCount ||
      a.streamId.localeCompare(b.streamId)
  );
}

export function filterStreams(
  streams: readonly TwitchStream[],
  { gameId, verifiedOnly }: TwitchStreamFilter
): TwitchStream[] {
  return streams.filter(
    (stream) =>
      (!gameId || stream.gameIds.includes(gameId)) && (!verifiedOnly || stream.verified)
  );
}

export function liveGames(
  streams: readonly TwitchStream[]
): { id: string; name: string }[] {
  const byId = new Map(streams.map((stream) => [stream.game.id, stream.game.name]));
  return [...byId]
    .map(([id, name]) => ({ id, name }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

// A game page links with its own translation id, while the game list names each game by one translation
export function representativeGameId(
  streams: readonly TwitchStream[],
  gameId: string | null
): string | null {
  if (!gameId) {
    return null;
  }
  return streams.find((stream) => stream.gameIds.includes(gameId))?.game.id ?? null;
}
