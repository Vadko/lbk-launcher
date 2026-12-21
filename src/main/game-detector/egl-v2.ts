import * as fs from 'fs';
import { LRUCache } from 'lru-cache';
import * as os from 'os';
import * as path from 'path';
import { z } from 'zod';
import { isPathInside, readTextOrNull } from '../utils/fs-safe';
import { isFlatpak } from '../utils/host-exec';
import { readJsonFile } from '../utils/json-file';
import { parseLaunchCommand } from '../utils/launch-command';
import { isLinux, isWindows } from '../utils/platform';

// One line of EGLv2's append-only install log; the header line has no installationId
const installationSchema = z.object({
  installationId: z.string().min(1),
  complete: z.boolean().optional(),
  deleted: z.boolean().optional(),
  dir: z.string().optional(),
  parentInstallationId: z.string().optional(),
  namespace: z.string().optional(),
  itemId: z.string().optional(),
  artifactId: z.string().optional(),
  launchExecutable: z.string().optional(),
  launchCommand: z.string().optional(),
});

type InstallationRecord = z.infer<typeof installationSchema>;

type EglInstall = InstallationRecord & { dir: string };

const EGL_DATA_DIR = 'com.epicgames.eglv2';

const localAppData = () =>
  process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');

export function getEglDataRoot(): string | null {
  // The Windows preview keeps the same data root as the Linux build, under LOCALAPPDATA
  if (isWindows()) {
    return path.join(localAppData(), EGL_DATA_DIR);
  }
  if (!isLinux()) {
    return null;
  }
  // Inside our Flatpak XDG_DATA_HOME points at the sandbox, not where EGL writes
  const dataHome =
    (!isFlatpak() && process.env.XDG_DATA_HOME) ||
    path.join(os.homedir(), '.local/share');
  return path.join(dataHome, EGL_DATA_DIR);
}

export function getEglInstallationsPath(): string | null {
  const root = getEglDataRoot();
  return root && path.join(root, 'installations.jsonl');
}

function parseRecord(line: string): InstallationRecord | undefined {
  try {
    return installationSchema.safeParse(JSON.parse(line)).data;
  } catch {
    return undefined;
  }
}

function replayInstalls(log: string): EglInstall[] {
  const latest = new Map(
    log
      .split('\n')
      .map(parseRecord)
      .filter((record) => record !== undefined)
      .map((record) => [record.installationId, record])
  );
  return [...latest.values()].flatMap(({ dir, ...record }) =>
    record.complete &&
    !record.deleted &&
    !record.parentInstallationId &&
    dir &&
    path.isAbsolute(dir)
      ? [{ ...record, dir }]
      : []
  );
}

// Keyed by the log's contents: an unchanged file is not parsed again
const installs = new LRUCache<string, EglInstall[]>({
  max: 1,
  memoMethod: replayInstalls,
});

function getEglInstalls(): EglInstall[] {
  const file = getEglInstallationsPath();
  const log = file ? readTextOrNull(file) : null;
  return log ? installs.memo(log).filter(({ dir }) => fs.existsSync(dir)) : [];
}

export function getEglInstallDirs(): string[] {
  return getEglInstalls().map(({ dir }) => dir);
}

export function findEglInstallDir(folderName: string): string | undefined {
  const dir = getEglInstallDirs().find(
    (installDir) => path.basename(installDir).toLowerCase() === folderName.toLowerCase()
  );
  if (dir) {
    console.log(`[Epic] ✓ Game found (Epic Games Launcher): ${dir}`);
  }
  return dir;
}

const pinCacheSchema = z.object({ version: z.string().min(1) });

// EGL keeps the GE-Proton it downloaded in a folder named after the version pin-cache.json pins
function getEglProtonDir(root: string): string | null {
  const runtime = path.join(root, 'compat/runtime');
  const pin = readJsonFile(path.join(runtime, 'pin-cache.json'), pinCacheSchema);
  const dir = pin && path.join(runtime, pin.version);
  return dir && isPathInside(runtime, dir) && fs.existsSync(path.join(dir, 'proton'))
    ? dir
    : null;
}

// The preview installs per user; its uninstall may leave the log behind
export function isEglPreviewInstalled(): boolean {
  return (
    isWindows() &&
    fs.existsSync(
      path.join(localAppData(), 'Epic Games', 'Launcher', 'EpicGamesLauncher.exe')
    )
  );
}

const pathKey = (dir: string) => {
  const resolved = path.resolve(dir);
  return isWindows() ? resolved.toLowerCase() : resolved;
};

function findEglInstall(gameDir: string): EglInstall | undefined {
  const key = pathKey(gameDir);
  return getEglInstalls().find(({ dir }) => pathKey(dir) === key);
}

export function isEglInstall(gameDir: string): boolean {
  return findEglInstall(gameDir) !== undefined;
}

// EGL's own app id, also the key of its per-game settings
export function getEglAppId(gameDir: string): string | null {
  const install = findEglInstall(gameDir);
  return install?.namespace && install.itemId && install.artifactId
    ? `${install.namespace}:${install.itemId}:${install.artifactId}`
    : null;
}

// The deep-link id; EGLv2 resolves it, and a bare manifest AppName it does not
export function getEglDeepLink(gameDir: string): string | null {
  const appId = getEglAppId(gameDir);
  return (
    appId &&
    `com.epicgames.launcher://apps/${appId.split(':').map(encodeURIComponent).join('%3A')}?action=launch&silent=true`
  );
}

export interface EglLaunchTarget {
  gameDir: string;
  executable: string;
  args: string[];
  prefix: string;
  protonDir: string;
}

// The compat data dir EGL runs a game with, for any file inside that game's folder
export function findEglPrefix(filePath: string): string | null {
  const root = isLinux() ? getEglDataRoot() : null;
  const artifactId = root
    ? getEglInstalls().find(({ dir }) => isPathInside(dir, filePath))?.artifactId
    : undefined;
  if (!root || !artifactId) {
    return null;
  }
  const compatData = path.join(root, 'compat/compatdata');
  const prefix = path.join(compatData, artifactId);
  return isPathInside(compatData, prefix) ? prefix : null;
}

// Proton is the Linux build's own runner; the Windows preview runs the game itself
export function getEglLaunchTarget(gameDir: string): EglLaunchTarget | null {
  const root = isLinux() ? getEglDataRoot() : null;
  const install = findEglInstall(gameDir);
  const protonDir = root && getEglProtonDir(root);
  if (!root || !install?.artifactId || !install.launchExecutable || !protonDir) {
    return null;
  }
  const launchCommand = parseLaunchCommand(install.launchCommand ?? '');
  if (!launchCommand) {
    console.warn(
      '[EGL] Launch command needs a shell, launching without it:',
      install.launchCommand
    );
  }
  const executable = path.join(gameDir, install.launchExecutable.replaceAll('\\', '/'));
  const compatData = path.join(root, 'compat/compatdata');
  const prefix = path.join(compatData, install.artifactId);
  return isPathInside(gameDir, executable) &&
    isPathInside(compatData, prefix) &&
    fs.existsSync(executable)
    ? {
        gameDir,
        executable,
        args: launchCommand?.args ?? [],
        prefix,
        protonDir,
      }
    : null;
}
