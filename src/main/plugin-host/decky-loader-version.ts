import * as path from 'node:path';
import { getSteamPath } from '@/main/game-detector/steam';
import type { DeckyInfo } from '@/main/utils/decky';
import { readTextOrNull } from '@/main/utils/fs-safe';
import { compareVersions } from '@/shared/version';

// The first Decky line that loads its frontend into Steam's Vite UI, prereleases included.
const VITE_DECKY = '4.0.0-0';

function isViteSteamUi(indexHtml: string | null): boolean {
  return indexHtml !== null && /<script\b[^>]*\btype="module"/.test(indexHtml);
}

// The installer writes "null" when GitHub gave it no release, so an unreadable version never counts as old.
export function loaderTooOld(
  loaderVersion: string | null,
  indexHtml: string | null
): boolean {
  return (
    loaderVersion !== null &&
    /^v?\d+\.\d/.test(loaderVersion) &&
    compareVersions(loaderVersion, VITE_DECKY) < 0 &&
    isViteSteamUi(indexHtml)
  );
}

// The service of such a loader runs and answers, but Decky never shows up in Steam and runs no plugin.
export function isDeckyLoaderOutdated(decky: DeckyInfo | null): boolean {
  const steamPath = decky?.loaderVersion ? getSteamPath() : null;
  return (
    steamPath !== null &&
    loaderTooOld(
      decky?.loaderVersion ?? null,
      readTextOrNull(path.join(steamPath, 'steamui', 'index.html'))
    )
  );
}
