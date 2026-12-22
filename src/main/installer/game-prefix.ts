import fs from 'fs';
import path from 'path';
import { findEglPrefix } from '../game-detector/egl-v2';
import {
  findSteamAppId,
  getInstalledSteamGames,
  getSteamPath,
} from '../game-detector/steam';
import { readTextOrNull, realpathOrNull } from '../utils/fs-safe';
import { steamChosenProton } from './steam-compat-tool';

function findSteamPrefix(filePath: string): string | null {
  const appId = findSteamAppId(filePath);
  const gameDir = appId && getInstalledSteamGames().byAppId.get(appId);
  if (!appId || !gameDir) {
    return null;
  }
  const steamPath = getSteamPath();
  // <library>/steamapps/common/<installdir>: the prefix lives in the same steamapps.
  const candidates = [
    path.join(path.dirname(path.dirname(gameDir)), 'compatdata', String(appId)),
    ...(steamPath
      ? [path.join(steamPath, 'steamapps', 'compatdata', String(appId))]
      : []),
  ];
  // Steam creates the prefix in the game's own library on its first launch, so a missing one goes there too.
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'pfx'))) ?? candidates[0];
}

// The STEAM_COMPAT_DATA_PATH the game itself runs with, so files a translation script puts into AppData or Documents stay where the game reads them.
export function findGamePrefix(filePath: string): string | null {
  return findSteamPrefix(filePath) ?? findEglPrefix(filePath);
}

// The prefix only once Proton has run the game: pfx is its own first write.
export function findRunGamePrefix(filePath: string): string | null {
  const prefix = findGamePrefix(filePath);
  return prefix && fs.existsSync(path.join(prefix, 'pfx')) ? prefix : null;
}

// Native Linux scripts get the prefix of a game that already ran under Proton, so they need not guess it.
export function gamePrefixEnv(filePath: string): Record<string, string> {
  const prefix = findRunGamePrefix(filePath);
  return prefix
    ? { STEAM_COMPAT_DATA_PATH: prefix, WINEPREFIX: path.join(prefix, 'pfx') }
    : {};
}

// config_info lists the paths of the Proton that last ran the prefix, its fonts dir among them (dist/ before Proton 5.13).
function protonDirOfPrefix(compatDataPath: string): string | null {
  const lines =
    readTextOrNull(path.join(compatDataPath, 'config_info'))?.split('\n') ?? [];
  const fonts = lines
    .map((line) => /^(\/.+?)\/(?:files|dist)\/share\/fonts\/?$/.exec(line.trim()))
    .find((match) => match !== null);
  return fonts ? fonts[1] : null;
}

// The Proton the game runs with: Steam's choice in its properties, else the one that built its prefix, so the installer does not up- or downgrade it.
export async function findGameProton<T extends { name: string; path: string }>(
  filePath: string,
  protons: T[]
): Promise<T | undefined> {
  const appId = findSteamAppId(filePath);
  const chosen = appId && (await steamChosenProton(appId, protons));
  if (chosen) {
    return chosen;
  }
  const prefix = findGamePrefix(filePath);
  const dir = prefix && protonDirOfPrefix(prefix);
  const real = dir && realpathOrNull(dir);
  return real
    ? protons.find((proton) => realpathOrNull(path.dirname(proton.path)) === real)
    : undefined;
}
