import fs from 'fs';
import path from 'path';
import { getAllInstalledSteamGames, getSteamPath } from '../game-detector/steam';
import { isLinux } from '../utils/platform';

interface ProtonBuild {
  name: string;
  path: string;
}

// Where Steam looks for custom compatibility tools such as GE-Proton, besides its own root.
const SYSTEM_COMPAT_TOOL_DIRS = [
  '/usr/share/steam/compatibilitytools.d',
  '/usr/local/share/steam/compatibilitytools.d',
];

function steamProtons(): ProtonBuild[] {
  const version = (name: string) =>
    Number.parseFloat(name.match(/\d+(\.\d+)?/)?.[0] ?? '0');
  return [...getAllInstalledSteamGames().values()]
    .map((dir) => ({ name: path.basename(dir), path: path.join(dir, 'proton') }))
    .filter(
      ({ name, path: proton }) =>
        /proton/i.test(name) && !/beta/i.test(name) && fs.existsSync(proton)
    )
    .sort((a, b) => version(b.name) - version(a.name));
}

function compatToolDirs(): string[] {
  const steamPath = getSteamPath();
  const extra = (process.env.STEAM_EXTRA_COMPAT_TOOLS_PATHS ?? '')
    .split(':')
    .filter(Boolean);
  return [
    ...(steamPath ? [path.join(steamPath, 'compatibilitytools.d')] : []),
    ...extra,
    ...SYSTEM_COMPAT_TOOL_DIRS,
  ];
}

// Only Proton-based tools ship a `proton` script; Boxtron, Luxtorpeda and the like do not.
function customProtons(): ProtonBuild[] {
  const seen = new Set<string>();
  return compatToolDirs()
    .flatMap((root) => {
      try {
        return fs.readdirSync(root).map((name) => ({
          name,
          path: path.join(root, name, 'proton'),
        }));
      } catch {
        return [];
      }
    })
    .filter(({ name, path: proton }) => {
      if (seen.has(name) || !fs.existsSync(proton)) {
        return false;
      }
      seen.add(name);
      return true;
    })
    .sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }));
}

// Steam's own builds first, highest number first; custom ones such as GE-Proton after them.
export function findProtons(): ProtonBuild[] {
  return isLinux() ? [...steamProtons(), ...customProtons()] : [];
}
