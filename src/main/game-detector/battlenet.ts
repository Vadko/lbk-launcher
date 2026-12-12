import { A } from '@mobily/ts-belt';
import * as fs from 'fs';
import * as path from 'path';
import { enumerateKeysSafe, HKEY } from 'registry-js';
import { readFileOrNull } from '../utils/fs-safe';
import { isWindows } from '../utils/platform';
import { getRegistryString } from '../utils/registry';
import { readBattleNetProductDb } from './battlenet-product-db';
import { logIfChanged } from './log-if-changed';

interface BattleNetInstalledGame {
  uid: string;
  // The registry fallback knows only the uid
  productCode: string | null;
  installDir: string;
}

const UNINSTALL_KEYS = [
  'SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  'SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
];

const CLIENT_UIDS = new Set(['agent', 'battle.net', 'bna']);

// product.db writes forward slashes (C:/Program Files (x86)/StarCraft)
const normalizeDir = (dir: string) => dir.replace(/\//g, path.sep).replace(/[\\/]+$/, '');

export function getBattleNetProductDbPath(): string | null {
  const programData = process.env.PROGRAMDATA ?? process.env.ALLUSERSPROFILE;
  return isWindows() && programData
    ? path.join(programData, 'Battle.net', 'Agent', 'product.db')
    : null;
}

function readProductDb(): ReturnType<typeof readBattleNetProductDb> {
  const dbPath = getBattleNetProductDbPath();
  const bytes = dbPath ? readFileOrNull(dbPath) : null;
  return bytes ? readBattleNetProductDb(bytes) : { games: [], clientDir: null };
}

// The uids are every product listed, so an unfinished install there outweighs its uninstall entry
function getGamesFromProductDb(): { games: BattleNetInstalledGame[]; uids: Set<string> } {
  const products = readProductDb().games;
  return {
    games: products
      .filter((product) => product.installed)
      .map((product) => ({
        uid: product.uid,
        productCode: product.productCode,
        installDir: normalizeDir(product.installPath),
      })),
    uids: new Set(products.map((product) => product.uid)),
  };
}

// Each game's uninstall entry runs "Blizzard Uninstaller.exe" ... --uid=<uid>
function getGamesFromRegistry(): BattleNetInstalledGame[] {
  return UNINSTALL_KEYS.flatMap((root) =>
    A.filterMap(enumerateKeysSafe(HKEY.HKEY_LOCAL_MACHINE, root), (name) => {
      const key = `${root}\\${name}`;
      const uninstall = getRegistryString(
        HKEY.HKEY_LOCAL_MACHINE,
        key,
        'UninstallString'
      );
      const uid = uninstall?.toLowerCase().includes('blizzard uninstaller.exe')
        ? uninstall.match(/--uid=([^\s"]+)/)?.[1]
        : undefined;
      const location = getRegistryString(HKEY.HKEY_LOCAL_MACHINE, key, 'InstallLocation');
      if (!uid || !location || CLIENT_UIDS.has(uid.toLowerCase())) {
        return undefined;
      }
      return { uid, productCode: null, installDir: normalizeDir(location.trim()) };
    })
  );
}

function getBattleNetInstalledGames(): readonly BattleNetInstalledGame[] {
  if (!isWindows()) {
    return [];
  }
  const productDb = getGamesFromProductDb();
  const registry = getGamesFromRegistry().filter((game) => !productDb.uids.has(game.uid));
  const games = A.uniqBy(
    // product.db can list a game for a while after its folder is gone
    [...productDb.games, ...registry].filter(
      (game) => game.installDir && fs.existsSync(game.installDir)
    ),
    (game) => path.resolve(game.installDir).toLowerCase()
  );
  if (games.length > 0) {
    logIfChanged(
      'battlenet-installed',
      `[BattleNet] Found ${games.length} installed games: ${games.map((g) => path.basename(g.installDir)).join(', ')}`
    );
  }
  return games;
}

export function findBattleNetGame(gameFolderName: string): string | null {
  console.log(`[BattleNet] Searching for game: "${gameFolderName}"`);

  const target = gameFolderName.toLowerCase();
  const game = getBattleNetInstalledGames().find(
    (entry) => path.basename(entry.installDir).toLowerCase() === target
  );
  if (game) {
    console.log(`[BattleNet] ✓ Game found: ${game.installDir}`);
    return game.installDir;
  }

  console.warn(`[BattleNet] ✗ Game "${gameFolderName}" not found`);
  return null;
}

export function getInstalledBattleNetGamePaths(): string[] {
  try {
    return getBattleNetInstalledGames().map((game) => path.basename(game.installDir));
  } catch (error) {
    console.error('[BattleNet] Error getting game paths:', error);
    return [];
  }
}

export function getBattleNetProduct(
  installDir: string
): Pick<BattleNetInstalledGame, 'uid' | 'productCode'> | null {
  const target = path.resolve(installDir).toLowerCase();
  const game = getBattleNetInstalledGames().find(
    (entry) => path.resolve(entry.installDir).toLowerCase() === target
  );
  return game ? { uid: game.uid, productCode: game.productCode } : null;
}

export function getBattleNetClientPath(): string | null {
  if (!isWindows()) {
    return null;
  }
  const { clientDir } = readProductDb();
  const registryDirs = UNINSTALL_KEYS.map((root) =>
    getRegistryString(HKEY.HKEY_LOCAL_MACHINE, `${root}\\Battle.net`, 'InstallLocation')
  );
  const exes = A.filterMap([clientDir, ...registryDirs], (dir) => {
    const trimmed = dir?.trim();
    return trimmed ? path.join(normalizeDir(trimmed), 'Battle.net.exe') : undefined;
  });
  return exes.find((exe) => fs.existsSync(exe)) ?? null;
}

export function getBattleNetStateChangedAt(uid: string): number | null {
  return readProductDb().games.find((game) => game.uid === uid)?.stateChangedAt ?? null;
}
