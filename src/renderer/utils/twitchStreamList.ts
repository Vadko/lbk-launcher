import { A } from '@mobily/ts-belt';
import type { TwitchStream } from '@/shared/twitch-streams-types';

interface TwitchStreamFilter {
  gameId: string | null;
  tags: string[];
  verifiedOnly: boolean;
}

const MAX_TAGS = 12;

const tagKey = (tag: string) => tag.toLowerCase();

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
  { gameId, tags, verifiedOnly }: TwitchStreamFilter
): TwitchStream[] {
  const wanted = tags.map(tagKey);
  return streams.filter((stream) => {
    if (gameId && !stream.gameIds.includes(gameId)) {
      return false;
    }
    if (verifiedOnly && !stream.verified) {
      return false;
    }
    const own = new Set(stream.tags.map(tagKey));
    return wanted.every((tag) => own.has(tag));
  });
}

export function streamTags(streams: readonly TwitchStream[]): string[] {
  const byKey = new Map<string, { tag: string; count: number }>();
  for (const stream of streams) {
    for (const tag of A.uniqBy(stream.tags, tagKey)) {
      const key = tagKey(tag);
      const seen = byKey.get(key);
      byKey.set(key, { tag: seen?.tag ?? tag, count: (seen?.count ?? 0) + 1 });
    }
  }
  return (
    [...byKey.values()]
      // Streamers write their own tags, so most belong to one stream and filter nothing
      .filter(({ count }) => count > 1)
      .toSorted((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
      .slice(0, MAX_TAGS)
      .map(({ tag }) => tag)
  );
}

// A selected tag keeps its chip and spelling after a refresh drops or recases it
export function withSelectedTags(
  shared: readonly string[],
  selected: readonly string[]
): string[] {
  const picked = new Map(selected.map((tag) => [tagKey(tag), tag]));
  const shown = shared.map((tag) => picked.get(tagKey(tag)) ?? tag);
  return [...shown, ...selected.filter((tag) => !shown.includes(tag))];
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
