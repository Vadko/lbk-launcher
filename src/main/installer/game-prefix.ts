import fs from 'fs';
import path from 'path';
import { findEglPrefix } from '../game-detector/egl-v2';
import { getSteamPath } from '../game-detector/steam';
import { findSteamAppId } from '../game-launcher';
import { readTextOrNull, realpathOrNull } from '../utils/fs-safe';
import { steamChosenProton } from './steam-compat-tool';

// <library>/steamapps/common/<installdir>/…: the game folder and its library's steamapps.
function steamGameDir(filePath: string): { steamapps: string; gameDir: string } | null {
  const parts = path.resolve(filePath).split(path.sep);
  const common = parts.lastIndexOf('common');
  if (common < 1 || parts[common - 1] !== 'steamapps' || common + 2 > parts.length) {
    return null;
  }
  return {
    steamapps: parts.slice(0, common).join(path.sep),
    gameDir: parts.slice(0, common + 2).join(path.sep),
  };
}

async function findSteamGame(
  filePath: string
): Promise<{ steamapps: string; appId: string } | null> {
  const game = steamGameDir(filePath);
  const appId = game && (await findSteamAppId(game.gameDir));
  return game && appId ? { steamapps: game.steamapps, appId } : null;
}

async function findSteamPrefix(filePath: string): Promise<string | null> {
  const game = await findSteamGame(filePath);
  if (!game) {
    return null;
  }
  const { appId } = game;
  const steamPath = getSteamPath();
  const candidates = [
    path.join(game.steamapps, 'compatdata', appId),
    ...(steamPath ? [path.join(steamPath, 'steamapps', 'compatdata', appId)] : []),
  ];
  // Steam creates the prefix in the game's own library on its first launch, so a missing one goes there too.
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'pfx'))) ?? candidates[0];
}

// The STEAM_COMPAT_DATA_PATH the game itself runs with, so files a translation script puts into AppData or Documents stay where the game reads them.
export async function findGamePrefix(filePath: string): Promise<string | null> {
  return (await findSteamPrefix(filePath)) ?? findEglPrefix(filePath);
}

// The prefix only once Proton has run the game: pfx is its own first write.
export async function findRunGamePrefix(filePath: string): Promise<string | null> {
  const prefix = await findGamePrefix(filePath).catch(() => null);
  return prefix && fs.existsSync(path.join(prefix, 'pfx')) ? prefix : null;
}

// Native Linux scripts get the prefix of a game that already ran under Proton, so they need not guess it.
export async function gamePrefixEnv(filePath: string): Promise<Record<string, string>> {
  const prefix = await findRunGamePrefix(filePath);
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
  const steamGame = await findSteamGame(filePath).catch(() => null);
  const chosen = steamGame && (await steamChosenProton(steamGame.appId, protons));
  if (chosen) {
    return chosen;
  }
  const prefix = await findGamePrefix(filePath).catch(() => null);
  const dir = prefix && protonDirOfPrefix(prefix);
  const real = dir && realpathOrNull(dir);
  return real
    ? protons.find((proton) => realpathOrNull(path.dirname(proton.path)) === real)
    : undefined;
}
