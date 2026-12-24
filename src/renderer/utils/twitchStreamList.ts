import type { TwitchStream } from '@/shared/twitch-streams-types';

interface TwitchStreamFilter {
  gameId: string | null;
  verifiedOnly: boolean;
}

// The linked game stays: the card of an AI translation's own page leads here
export function withoutAiOnlyGames(
  streams: readonly TwitchStream[],
  linkedGameId: string | null
): TwitchStream[] {
  return streams.filter(
    ({ game, gameIds }) =>
      !game.isAiOnly || (linkedGameId !== null && gameIds.includes(linkedGameId))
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
