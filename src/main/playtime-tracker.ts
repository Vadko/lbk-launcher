/**
 * Playtime Tracker
 *
 * Tracks time played with a translation installed, via Steam playtime.
 * When playtime changes for an installed translation, the delta is sent to the server.
 *
 * How it works:
 * 1. On launcher start — read the current playtime for games with installed translations
 * 2. On launcher exit — compare against the starting value
 * 3. If there is a difference — send it to the server
 */

import { app } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { getDatabase } from './db/database';
import { readSteamPlaytimes } from './game-detector/steam';
import { getLocallyInstalledGameIds } from './installer/cache';
import {
  type PlaytimeCache,
  type PlaytimeDelta,
  playtimeDeltas,
} from './playtime-deltas';
import { isLocalizationAnalyticsEnabled } from './utils/store-storage';

// ============================================================================
// State
// ============================================================================

let sessionCache: PlaytimeCache | null = null;

// ============================================================================
// Cache File Management
// ============================================================================

function getCacheFilePath(): string {
  return path.join(app.getPath('userData'), 'playtime-cache.json');
}

function readCacheFromDisk(): PlaytimeCache | null {
  try {
    const filePath = getCacheFilePath();
    if (!fs.existsSync(filePath)) {
      return null;
    }

    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content) as PlaytimeCache;
  } catch (error) {
    console.error('[PlaytimeTracker] Error reading cache:', error);
    return null;
  }
}

function writeCacheToDisk(cache: PlaytimeCache): void {
  try {
    const filePath = getCacheFilePath();
    fs.writeFileSync(filePath, JSON.stringify(cache, null, 2), 'utf8');
    console.log('[PlaytimeTracker] Cache saved to disk');
  } catch (error) {
    console.error('[PlaytimeTracker] Error writing cache:', error);
  }
}

function deleteCacheFromDisk(): void {
  try {
    const filePath = getCacheFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error('[PlaytimeTracker] Error deleting cache:', error);
  }
}

// ============================================================================
// Installed Games with Steam App ID
// ============================================================================

interface InstalledGameWithSteamId {
  gameId: string;
  steamAppId: number;
}

/**
 * Get list of installed games that have Steam App ID
 */
async function getInstalledGamesWithSteamIds(): Promise<InstalledGameWithSteamId[]> {
  const result: InstalledGameWithSteamId[] = [];

  try {
    // File installs plus workshop installs
    const installedGameIds = await getLocallyInstalledGameIds();
    console.log(
      `[PlaytimeTracker] Found ${installedGameIds.size} installed localizations`
    );

    if (installedGameIds.size === 0) {
      return result;
    }

    const db = getDatabase();

    for (const gameId of installedGameIds) {
      try {
        const game = db
          .prepare('SELECT steam_app_id FROM games WHERE id = ?')
          .get(gameId) as { steam_app_id: number | null } | undefined;

        if (game?.steam_app_id) {
          result.push({
            gameId,
            steamAppId: game.steam_app_id,
          });
          console.log(
            `[PlaytimeTracker]   - ${gameId} -> Steam App ${game.steam_app_id}`
          );
        } else {
          console.log(`[PlaytimeTracker]   - ${gameId} -> no steam_app_id in DB`);
        }
      } catch (err) {
        console.log(`[PlaytimeTracker]   - ${gameId} -> not found in DB`);
      }
    }
  } catch (error) {
    console.error('[PlaytimeTracker] Error getting installed games:', error);
  }

  console.log(`[PlaytimeTracker] Games with Steam App ID: ${result.length}`);
  return result;
}

// ============================================================================
// Main Functions
// ============================================================================

function logDeltas(deltas: PlaytimeDelta[]): void {
  for (const { gameId, deltaMinutes } of deltas) {
    console.log(`[PlaytimeTracker]   - ${gameId}: +${deltaMinutes} minutes`);
  }
}

/**
 * Called at launcher startup
 * 1. First checks for orphaned cache from previous session (crash recovery)
 * 2. Then records current playtime for all installed games
 *
 * Returns deltas from orphaned session (if any) for immediate sending
 */
export async function recordPlaytimeAtSessionStart(): Promise<PlaytimeDelta[]> {
  if (!isLocalizationAnalyticsEnabled()) {
    sessionCache = null;
    deleteCacheFromDisk();
    return [];
  }

  console.log('[PlaytimeTracker] Recording playtime at session start...');

  const recoveredDeltas = recoverOrphanedSession();

  try {
    const steam = readSteamPlaytimes();
    if (!steam) {
      console.log('[PlaytimeTracker] Steam playtime is not readable, nothing recorded');
      return recoveredDeltas;
    }

    const installedGames = await getInstalledGamesWithSteamIds();
    if (installedGames.length === 0) {
      console.log('[PlaytimeTracker] No installed games with Steam App IDs found');
      sessionCache = null;
      deleteCacheFromDisk();
      return recoveredDeltas;
    }

    const entries = installedGames.map(({ gameId, steamAppId }) => {
      const playtime = steam.playtimes.get(steamAppId);
      return {
        steamAppId,
        gameId,
        playtimeAtStart: playtime?.playtimeMinutes ?? 0,
        lastPlayedAtStart: playtime?.lastPlayed,
      };
    });

    sessionCache = {
      sessionStart: new Date().toISOString(),
      steamAccountId: steam.accountId,
      entries,
    };

    // Save to disk in case of crash
    writeCacheToDisk(sessionCache);

    console.log(`[PlaytimeTracker] Recorded playtime for ${entries.length} games`);
    for (const entry of entries) {
      console.log(
        `[PlaytimeTracker]   - ${entry.gameId}: ${entry.playtimeAtStart} minutes (Steam App ${entry.steamAppId})`
      );
    }
  } catch (error) {
    console.error('[PlaytimeTracker] Error recording playtime at start:', error);
  }

  return recoveredDeltas;
}

/**
 * Recover playtime data from a previous session that didn't close properly
 * (crash, force quit, kill process)
 */
function recoverOrphanedSession(): PlaytimeDelta[] {
  // A cache in memory means the one on disk is from this session
  const orphanedCache = sessionCache ? null : readCacheFromDisk();
  if (!orphanedCache) {
    return [];
  }

  try {
    console.log(
      `[PlaytimeTracker] Found orphaned cache from ${orphanedCache.sessionStart} with ${orphanedCache.entries.length} entries, recovering...`
    );
    const steam = readSteamPlaytimes(orphanedCache.steamAccountId);
    const deltas = steam
      ? playtimeDeltas(orphanedCache, steam.playtimes, Date.now())
      : [];
    logDeltas(deltas);
    return deltas;
  } catch (error) {
    console.error('[PlaytimeTracker] Error recovering orphaned session:', error);
    return [];
  } finally {
    deleteCacheFromDisk();
  }
}

/**
 * Called at launcher shutdown
 * Compares current playtime with recorded values and returns deltas
 */
export async function calculatePlaytimeDeltas(): Promise<PlaytimeDelta[]> {
  // Toggled off mid-session: drop whatever was cached at startup instead of reading Steam again.
  if (!isLocalizationAnalyticsEnabled()) {
    sessionCache = null;
    deleteCacheFromDisk();
    return [];
  }

  console.log('[PlaytimeTracker] Calculating playtime deltas...');

  try {
    if (!sessionCache) {
      console.log('[PlaytimeTracker] No cache found, skipping delta calculation');
      return [];
    }

    const steam = readSteamPlaytimes(sessionCache.steamAccountId);
    if (!steam) {
      console.log(
        '[PlaytimeTracker] Steam playtime is not readable, left for next start'
      );
      return [];
    }

    const deltas = playtimeDeltas(sessionCache, steam.playtimes, Date.now());
    sessionCache = null;
    deleteCacheFromDisk();

    console.log(`[PlaytimeTracker] Found ${deltas.length} games with playtime changes`);
    logDeltas(deltas);
    return deltas;
  } catch (error) {
    console.error('[PlaytimeTracker] Error calculating deltas:', error);
    return [];
  }
}
