import { z } from 'zod';
import type { TwitchStream, TwitchStreams } from '../shared/twitch-streams-types';
import { GamesRepository } from './db/games-repository';
import { getSupabaseClient } from './db/supabase-client';
import { serverNow } from './utils/server-clock';

// The server's worker refreshes every 30 minutes; past this two runs were missed and the streams may have ended
const STALE_AFTER_MS = 65 * 60_000;

const streamSchema = z.object({
  streamId: z.string(),
  userLogin: z.string(),
  userName: z.string(),
  title: z.string(),
  language: z.string(),
  tags: z.array(z.string()),
  thumbnailUrl: z.string(),
  viewerCount: z.number(),
  startedAt: z.string(),
  verified: z.boolean(),
  gameIds: z.array(z.string()),
});

const snapshotSchema = z.object({
  fetchedAt: z.string().nullable(),
  streams: z.array(streamSchema),
});

export function isSnapshotStale(fetchedAt: string | null, now: number): boolean {
  if (fetchedAt === null) {
    return true;
  }
  const written = Date.parse(fetchedAt);
  return Number.isNaN(written) || now - written > STALE_AFTER_MS;
}

// null when no HTTP answer came: a lost connection is not an error to report
export async function fetchTwitchStreams(
  gameId: string | null,
  skipAiTranslations: boolean
): Promise<TwitchStreams | null> {
  const { data, error, status } = await getSupabaseClient().rpc(
    'get_twitch_streams',
    gameId ? { p_game_id: gameId } : {}
  );
  if (error) {
    // postgrest-js resolves a failed fetch with status 0 instead of throwing
    if (status === 0) {
      console.warn('[Twitch] get_twitch_streams got no answer:', error.message);
      return null;
    }
    throw error;
  }
  const snapshot = snapshotSchema.parse(data);
  if (isSnapshotStale(snapshot.fetchedAt, serverNow())) {
    return { fetchedAt: snapshot.fetchedAt, streams: [] };
  }

  const ids = [...new Set(snapshot.streams.flatMap((stream) => stream.gameIds))];
  // Catalog order puts a game's best translation first, so that one names the stream's game
  const games = GamesRepository.getInstance().getGamesByIds(ids);
  const streams = snapshot.streams.flatMap((stream): TwitchStream[] => {
    const own = new Set(stream.gameIds);
    const visible = games.filter((game) => own.has(game.id));
    const first = visible.find((game) => !skipAiTranslations || game.ai === null);
    if (!first) {
      return [];
    }
    const gameIds = visible.map((game) => game.id);
    return [
      {
        ...stream,
        gameIds,
        game: {
          id: first.id,
          name: first.name,
          isAdult: visible.some((game) => game.is_adult),
        },
      },
    ];
  });
  return { fetchedAt: snapshot.fetchedAt, streams };
}
