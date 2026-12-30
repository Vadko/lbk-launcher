/**
 * Game Detector - Main Entry Point
 * Detects installed games from Steam, Epic, GOG, Rockstar, Xbox, Ubisoft Connect, EA App and Battle.net
 */

import { D, G } from '@mobily/ts-belt';
import type { DetectedGame, InstallPath, Platform } from '../../shared/types';
import { fetchGames } from '../api';
import { normalizeInstalledFolder } from '../utils/install-path';
import { bottleGameCopies } from '../wine/bottle-game-copies';
import { findBattleNetGame } from './battlenet';
import { findEAGame } from './ea';
import { findEpicGame, getHeroicEpicAppName } from './epic';
import { findGOGGame, getHeroicGOGId } from './gog';
import { logIfChanged } from './log-if-changed';
import { findRockstarGame } from './rockstar';
import {
  findSteamGame,
  getInstalledSteamGamePaths,
  getInstalledSteamGames,
} from './steam';
import {
  getInstalledBattleNetGamePathsCached,
  getInstalledBottleGamePaths,
  getInstalledEpicGamePathsCached,
  getInstalledGOGGamePathsCached,
  getInstalledRegistryGamePaths,
  getInstalledXboxGamePaths,
} from './store-cache';
import type { GamePath } from './types'; // Used locally
import { findUplayGame } from './uplay';
import { findXboxGame } from './xbox';

// ============================================================================
// Main Detection Logic
// ============================================================================

export function detectGamePath(
  installPath: InstallPath | null | undefined,
  steamAppId?: number | null
): GamePath | null {
  if (!installPath || !installPath.type) {
    return null;
  }

  let foundPath: string | null = null;

  switch (installPath.type) {
    case 'steam':
      if (!installPath.path && G.isNullable(steamAppId)) {
        return null;
      }
      foundPath = findSteamGame(installPath.path, steamAppId);
      return {
        platform: 'steam',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'gog':
      if (!installPath.path) {
        return null;
      }
      foundPath = findGOGGame(installPath.path);
      return {
        platform: 'gog',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'epic':
      if (!installPath.path) {
        return null;
      }
      foundPath = findEpicGame(installPath.path);
      return {
        platform: 'epic',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'rockstar':
      if (!installPath.path) {
        return null;
      }
      foundPath = findRockstarGame(installPath.path);
      return {
        platform: 'rockstar',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'xbox':
      if (!installPath.path) {
        return null;
      }
      foundPath = findXboxGame(installPath.path);
      return {
        platform: 'xbox',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'uplay':
      if (!installPath.path) {
        return null;
      }
      foundPath = findUplayGame(installPath.path);
      return {
        platform: 'uplay',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'ea':
      if (!installPath.path) {
        return null;
      }
      foundPath = findEAGame(installPath.path);
      return {
        platform: 'ea',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'battlenet':
      if (!installPath.path) {
        return null;
      }
      foundPath = findBattleNetGame(installPath.path);
      return {
        platform: 'battlenet',
        path: foundPath || '',
        exists: !!foundPath,
      };

    case 'emulator':
    case 'other':
      if (!installPath.path) {
        return null;
      }
      // These platforms require manual path selection
      return {
        platform: installPath.type,
        path: '',
        exists: false,
      };
  }

  return null;
}

/**
 * Detect all possible paths for a game, then its copies in CrossOver bottles (macOS only)
 */
export function detectGamePaths(
  installPaths: InstallPath[],
  steamAppId?: number | null
): GamePath[] {
  const results: GamePath[] = [];

  for (const installPath of installPaths) {
    const gamePath = detectGamePath(installPath, steamAppId);
    if (gamePath) {
      results.push(gamePath);
    }
  }

  return [...results, ...bottleGameCopies(installPaths, steamAppId)];
}

/**
 * Get the first available game path
 */
export function getFirstAvailableGamePath(
  installPaths: InstallPath[],
  steamAppId?: number | null
): GamePath | null {
  const paths = detectGamePaths(installPaths, steamAppId);
  return paths.find((p) => p.exists) || null;
}

function probeStore(name: string, probe: () => string[]): string[] {
  try {
    return probe();
  } catch (error) {
    console.error(`[GameDetector] Error getting ${name} games:`, error);
    return [];
  }
}

type ScannedPlatform = Exclude<Platform, 'emulator' | 'other'>;

function getInstalledGamePathsByPlatform(): Record<ScannedPlatform, string[]> {
  // GOG and Epic games in CrossOver bottles share one cached list
  const bottle = probeStore('Wine prefix', getInstalledBottleGamePaths);
  const byPlatform: Record<ScannedPlatform, string[]> = {
    steam: probeStore('Steam', getInstalledSteamGamePaths),
    gog: [...probeStore('GOG', getInstalledGOGGamePathsCached), ...bottle],
    epic: [...probeStore('Epic', getInstalledEpicGamePathsCached), ...bottle],
    xbox: probeStore('Xbox', getInstalledXboxGamePaths),
    battlenet: probeStore('Battle.net', getInstalledBattleNetGamePathsCached),
    ...getInstalledRegistryGamePaths(),
  };
  logIfChanged(
    'installed-paths',
    `[GameDetector] Found ${new Set(Object.values(byPlatform).flat()).size} installed game paths on system`
  );
  return byPlatform;
}

export function getAllInstalledGamePaths(): string[] {
  return [...new Set(Object.values(getInstalledGamePathsByPlatform()).flat())];
}

// Steam by app id first, then each install path against the folders of its own store only
export function getDetectedGames(): DetectedGame[] {
  const { games } = fetchGames();
  const { byFolder: steamByFolder, byAppId: steamByAppId } = getInstalledSteamGames();

  const installedFolders: Partial<Record<Platform, Set<string>>> = D.map(
    getInstalledGamePathsByPlatform(),
    (paths) =>
      new Set(
        paths.flatMap((p) => {
          const folder = p
            .replace(/[\\/]$/, '')
            .split(/[\\/]/)
            .pop();
          return folder ? [folder.toLowerCase()] : [];
        })
      )
  );

  const detected: DetectedGame[] = [];

  for (const game of games) {
    try {
      // Steam app id — authoritative primary
      if (game.steam_app_id != null) {
        const steamPath = steamByAppId.get(game.steam_app_id);
        if (steamPath) {
          detected.push({ gameId: game.id, platform: 'steam', path: steamPath });
          continue;
        }
      }

      if (!Array.isArray(game.install_paths)) {
        continue;
      }

      // Fallback — installdir (Steam) / folder name (other platforms)
      for (const installPath of game.install_paths) {
        if (!installPath?.path) {
          continue;
        }
        const folder = normalizeInstalledFolder(installPath.path);

        if (installPath.type === 'steam') {
          const steamPath = steamByFolder.get(folder);
          if (steamPath) {
            detected.push({ gameId: game.id, platform: 'steam', path: steamPath });
            break;
          }
        }
        if (installPath.type && installedFolders[installPath.type]?.has(folder)) {
          detected.push({
            gameId: game.id,
            platform: installPath.type,
            path: installPath.path,
          });
          break;
        }
      }
    } catch (error) {
      console.error(`[GameDetector] Failed to check game ${game.id}:`, error);
    }
  }

  console.log(`[GameDetector] Detected ${detected.length} installed catalog games`);
  return detected;
}

interface HeroicGameInfo {
  appName: string;
  runner: 'gog' | 'legendary';
}

export function getHeroicGame(gamePath: string): HeroicGameInfo | null {
  const gogId = getHeroicGOGId(gamePath);
  if (gogId) {
    return { appName: gogId, runner: 'gog' };
  }

  const epicAppName = getHeroicEpicAppName(gamePath);
  if (epicAppName) {
    return { appName: epicAppName, runner: 'legendary' };
  }

  return null;
}
