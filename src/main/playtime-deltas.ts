import type { SteamAppPlaytime } from './utils/vdf-parser';

interface PlaytimeCacheEntry {
  steamAppId: number;
  gameId: string;
  /** Minutes */
  playtimeAtStart: number;
  /** Unix seconds */
  lastPlayedAtStart?: number;
}

export interface PlaytimeCache {
  /** ISO string */
  sessionStart: string;
  /** Absent in a cache an older version left */
  steamAccountId?: string;
  entries: PlaytimeCacheEntry[];
}

export interface PlaytimeDelta {
  gameId: string;
  steamAppId: number;
  deltaMinutes: number;
}

const MINUTE_MS = 60_000;
const ROUNDING_MINUTES = 10;
// Steam that loses its connection mid-game keeps the time of its last contact
const LAST_PLAYED_LAG_MINUTES = 60;
const MAX_HEAD_START_MINUTES = 24 * 60;

// Steam adds the playtime when a game exits, and until then LastPlayed holds the time it was started
function playStart(entry: PlaytimeCacheEntry, sessionStart: number): number {
  const lastPlayed = (entry.lastPlayedAtStart ?? 0) * 1000;
  const couldBeRunning = sessionStart - lastPlayed <= MAX_HEAD_START_MINUTES * MINUTE_MS;
  return couldBeRunning ? Math.min(lastPlayed, sessionStart) : sessionStart;
}

function playEnd({ lastPlayed }: SteamAppPlaytime, now: number): number {
  return lastPlayed === undefined
    ? now
    : Math.min(lastPlayed * 1000 + LAST_PLAYED_LAG_MINUTES * MINUTE_MS, now);
}

/** What was played since the cache was written, by the same account's playtimes. */
export function playtimeDeltas(
  cache: PlaytimeCache,
  playtimes: Map<number, SteamAppPlaytime>,
  now: number
): PlaytimeDelta[] {
  const sessionStart = Date.parse(cache.sessionStart);

  return cache.entries.flatMap((entry) => {
    const { gameId, steamAppId, playtimeAtStart } = entry;
    const current = playtimes.get(steamAppId);
    if (!current || current.playtimeMinutes <= playtimeAtStart) {
      return [];
    }

    const deltaMinutes = current.playtimeMinutes - playtimeAtStart;
    const possible =
      (playEnd(current, now) - playStart(entry, sessionStart)) / MINUTE_MS +
      ROUNDING_MINUTES;
    // Steam downloads an account's totals after a login, so a missing one can appear mid-session
    if (!(deltaMinutes <= possible)) {
      console.warn(
        `[PlaytimeTracker] ${gameId}: +${deltaMinutes} minutes do not fit in ${Math.round(possible)}, not counted`
      );
      return [];
    }
    return [{ gameId, steamAppId, deltaMinutes }];
  });
}
