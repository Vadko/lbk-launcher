import { A } from '@mobily/ts-belt';
import * as fs from 'fs';
import * as path from 'path';
import { enumerateKeysSafe, HKEY } from 'registry-js';
import { isWindows } from '../utils/platform';
import { getRegistryString } from '../utils/registry';

interface GogRegistryGame {
  productId: number;
  title: string;
  installationPath: string;
  exe: string | null;
  launchParam: string;
  workingDir: string | null;
}

interface KnownGogGame {
  productId?: number;
  installationPath?: string;
}

// The offline installers write only the 32-bit view, Galaxy 2.1 both
const GAMES_KEYS = ['SOFTWARE\\WOW6432Node\\GOG.com\\Games', 'SOFTWARE\\GOG.com\\Games'];

const pathKey = (dir: string) => path.resolve(dir).toLowerCase();

/** The ids GOG has registered, cheap enough to tell on every read whether the list changed. */
export function getGogRegistryIds(): string[] {
  return isWindows()
    ? GAMES_KEYS.flatMap((key) => [...enumerateKeysSafe(HKEY.HKEY_LOCAL_MACHINE, key)])
    : [];
}

function readGame(key: string, id: string): GogRegistryGame | undefined {
  const read = (name: string) =>
    getRegistryString(HKEY.HKEY_LOCAL_MACHINE, `${key}\\${id}`, name)?.trim() || null;
  const installationPath = read('path')?.replace(/[\\/]+$/, '');
  // A DLC registers its game's folder under its own id with dependsOn
  if (!installationPath || read('dependsOn') || !fs.existsSync(installationPath)) {
    return undefined;
  }
  return {
    productId: Number(id),
    title: read('gameName') ?? path.basename(installationPath),
    installationPath,
    exe: read('exe'),
    launchParam: read('launchParam') ?? '',
    workingDir: read('workingDir'),
  };
}

function getGogRegistryGames(): readonly GogRegistryGame[] {
  if (!isWindows()) {
    return [];
  }
  const games = GAMES_KEYS.flatMap((key) =>
    A.filterMap(enumerateKeysSafe(HKEY.HKEY_LOCAL_MACHINE, key), (id) =>
      readGame(key, id)
    )
  );
  return A.uniqBy(games, (game) => pathKey(game.installationPath));
}

/** Registered games Galaxy does not list: it knows nothing of a game from an offline installer. */
export function getGogGamesMissingFromGalaxy(
  galaxyGames: readonly KnownGogGame[]
): readonly GogRegistryGame[] {
  const present = galaxyGames.filter(
    (game) => game.installationPath && fs.existsSync(game.installationPath)
  );
  const ids = new Set(present.map((game) => game.productId));
  const paths = new Set(present.map((game) => pathKey(game.installationPath ?? '')));
  return getGogRegistryGames().filter(
    (game) => !ids.has(game.productId) && !paths.has(pathKey(game.installationPath))
  );
}

export function findGogRegistryGame(gamePath: string): GogRegistryGame | null {
  const target = pathKey(gamePath);
  return (
    getGogRegistryGames().find((game) => pathKey(game.installationPath) === target) ??
    null
  );
}
