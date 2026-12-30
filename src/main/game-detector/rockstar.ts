// Each game the launcher installs has an InstallFolder under Rockstar Games\<key>; keys come from its title metadata

import * as fs from 'fs';
import * as path from 'path';
import { enumerateKeysSafe, HKEY } from 'registry-js';
import { isWindows } from '../utils/platform';
import { getRegistryString } from '../utils/registry';
import { logIfChanged } from './log-if-changed';

const REGISTRY_ROOTS = [
  'SOFTWARE\\WOW6432Node\\Rockstar Games',
  'SOFTWARE\\Rockstar Games',
];

// The launcher and Social Club register an InstallFolder of their own
const NON_GAME_FOLDERS = new Set(['launcher', 'social club']);

function getGamesFromRegistry(): string[] {
  return REGISTRY_ROOTS.flatMap((root) =>
    enumerateKeysSafe(HKEY.HKEY_LOCAL_MACHINE, root).flatMap((key) => {
      const folder = getRegistryString(
        HKEY.HKEY_LOCAL_MACHINE,
        `${root}\\${key}`,
        'InstallFolder'
      )
        ?.trim()
        .replace(/[\\/]+$/, '');
      return folder ? [folder] : [];
    })
  );
}

function getGamesFromFolderScan(): string[] {
  const programFiles = process.env['PROGRAMFILES'] || 'C:\\Program Files';
  const programFilesX86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';

  return [programFiles, programFilesX86].flatMap((base) => {
    const dir = path.join(base, 'Rockstar Games');
    try {
      return fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(dir, entry.name));
    } catch {
      return [];
    }
  });
}

function getRockstarInstalledGames(): string[] {
  if (!isWindows()) {
    return [];
  }

  const byResolved = new Map<string, string>();
  for (const folder of [...getGamesFromRegistry(), ...getGamesFromFolderScan()]) {
    const resolved = path.resolve(folder).toLowerCase();
    if (
      !byResolved.has(resolved) &&
      !NON_GAME_FOLDERS.has(path.basename(folder).toLowerCase()) &&
      fs.existsSync(folder)
    ) {
      byResolved.set(resolved, folder);
    }
  }

  const games = [...byResolved.values()];
  logIfChanged(
    'rockstar-installed',
    `[Rockstar] Found ${games.length} games: ${games.join(', ')}`
  );
  return games;
}

export function findRockstarGame(gameFolderName: string): string | null {
  console.log(`[Rockstar] Searching for game: "${gameFolderName}"`);

  const target = gameFolderName.toLowerCase();
  const found = getRockstarInstalledGames().find(
    (folder) => path.basename(folder).toLowerCase() === target
  );
  if (found) {
    console.log(`[Rockstar] ✓ Game found: ${found}`);
    return found;
  }

  console.warn(`[Rockstar] ✗ Game "${gameFolderName}" not found`);
  return null;
}

export function getInstalledRockstarGamePaths(): string[] {
  try {
    return getRockstarInstalledGames().map((folder) => path.basename(folder));
  } catch (error) {
    console.error('[Rockstar] Error getting game paths:', error);
    return [];
  }
}
