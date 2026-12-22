import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@/shared/i18n/i18n';
import type { Game, InstallOptions } from '@/shared/types';

const REPO = path.resolve(__dirname, '../../..');
const state = vi.hoisted(() => ({
  root: '',
  userData: '',
  game: '',
  port: 0,
  lockedFile: '',
  failedCopy: '',
}));

vi.mock('electron', () => ({
  app: { isPackaged: false, getAppPath: () => REPO, getPath: () => state.userData },
}));
vi.mock('@/main/tracking', () => ({
  isCurrentSessionFirstLaunch: () => false,
  getSignedDownloadUrl: ({ archivePath }: { archivePath: string }) =>
    Promise.resolve({
      success: true,
      downloadUrl: `http://127.0.0.1:${state.port}/${archivePath}`,
      expiresIn: 3600,
    }),
}));
vi.mock('@/main/achievements', () => ({
  deliveryWithinInstallWait: vi.fn(),
  syncAchievementsToPlugin: vi.fn(),
}));
vi.mock('@/main/achievements/install', () => ({
  commitAchievementStrings: () => Promise.resolve(null),
  prepareAchievements: () =>
    Promise.resolve({ extracted: null, archiveHash: null, component: null }),
  removeInstalledAchievements: vi.fn(),
}));
vi.mock('@/main/game-detector', () => ({
  detectGamePath: () => null,
  detectGamePaths: () => [],
  getFirstAvailableGamePath: () => null,
}));
vi.mock('@/main/game-detector/xbox', () => ({ refreshXboxRootsForGame: vi.fn() }));
vi.mock('@/main/installer/egl-integration', () => ({
  applyEglIntegration: () => Promise.resolve({}),
}));
vi.mock('@/main/installer/steam-integration', () => ({
  applySteamIntegration: () => Promise.resolve({}),
}));
vi.mock('@/main/installer/mac-codesign', () => ({
  resignMacBundles: () => Promise.resolve(true),
}));
vi.mock('@/main/installer/mac-bundle', () => ({
  resolveMacBundleTarget: () => Promise.resolve({ target: null }),
}));
vi.mock('@/main/installer/platform', () => ({
  checkPlatformCompatibility: () => null,
  getInstallerFileName: () => null,
  isWindowsInstallerFile: () => false,
  runInstaller: vi.fn(),
  runUninstaller: vi.fn(),
}));
vi.mock('@/main/installer/proton-builds', () => ({ findProtons: () => [] }));
vi.mock('@/main/installer/game-prefix', () => ({
  findGameProton: () => Promise.resolve(undefined),
}));
vi.mock('@/main/installer/disk', () => ({ checkDiskSpace: () => Promise.resolve(1e15) }));
vi.mock('@/main/utils/game-build', () => ({
  resolveGameBuildOs: () => Promise.resolve('windows'),
}));
vi.mock('@/main/wine/bottle-game-copies', () => ({ findBottleGameCopy: () => null }));
vi.mock('@/main/wine/prefixes', () => ({ winePrefixRefOf: () => null }));
vi.mock('@/main/wine/run', () => ({ hasWineRunner: () => false }));
vi.mock('@/main/wine/bottle-steam', () => ({ artworkTargetForGame: () => null }));
vi.mock('@/main/utils/steam-artwork', () => ({ removeSteamArtwork: vi.fn() }));
vi.mock('@/main/installer/remove-steam-launch-options', () => ({
  removeSteamLaunchOptions: vi.fn(),
}));
vi.mock('@/main/db/games-repository', () => ({ GamesRepository: {} }));
vi.mock('@/main/utils/store-storage', () => ({ getWorkshopInstalledGameIds: () => [] }));

for (const level of ['log', 'warn', 'error'] as const) {
  vi.spyOn(console, level).mockImplementation(() => undefined);
}

// The delete helper binds fs.unlink when it loads, so the lock is set up before the import
const unlink = fs.unlink;
vi.spyOn(fs, 'unlink').mockImplementation(((
  file: fs.PathLike,
  done: (error: NodeJS.ErrnoException | null) => void
) => {
  if (String(file) === state.lockedFile) {
    done(
      Object.assign(new Error(`EBUSY: resource busy or locked, unlink '${file}'`), {
        code: 'EBUSY',
      })
    );
    return;
  }
  unlink(file, done);
}) as typeof fs.unlink);

// A copy that fails once, the way a disk running full or an antivirus lock does
const copyFile = fs.promises.copyFile;
vi.spyOn(fs.promises, 'copyFile').mockImplementation((from, to, mode) => {
  if (state.failedCopy && String(to) === state.failedCopy) {
    state.failedCopy = '';
    return Promise.reject(
      Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' })
    );
  }
  return copyFile(from, to, mode);
});

const { installTranslation } = await import('@/main/installer');
const { removeComponents, uninstallTranslation } = await import('./uninstall');

type Files = Record<string, string>;

const ORIGINALS: Files = {
  'game.exe': 'EXE',
  'Data/a.pak': 'A-ORIGINAL',
  'Data/sounds/b.pak': 'B-ORIGINAL',
};
const ARCHIVES: Record<string, Files> = {
  'text.zip': { 'Data/a.pak': 'A-UA', 'Data/new.pak': 'NEW-UA' },
  'voice.zip': { 'Data/sounds/b.pak': 'B-UA', 'Data/sounds/c.pak': 'C-UA' },
  'voice-shared.zip': { 'Data/a.pak': 'A-VOICE', 'Data/sounds/b.pak': 'B-UA' },
  'text-exe.zip': {
    'Data/a.pak': 'A-UA',
    'Data/new.pak': 'NEW-UA',
    'game.exe': 'EXE-UA',
  },
};

function bundled7z(): string | null {
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const bin: Partial<Record<NodeJS.Platform, string>> = {
    darwin: path.join(REPO, 'node_modules/7zip-bin-full/mac', arch, '7zz'),
    linux: path.join(REPO, 'node_modules/7zip-bin-full/linux', arch, '7zz'),
    win32: path.join(REPO, 'node_modules/7zip-bin-full/win', arch, '7z.exe'),
  };
  const file = bin[process.platform];
  return file && fs.existsSync(file) ? file : null;
}

function write(dir: string, files: Files): void {
  for (const [file, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), body);
  }
}

// The game folder as the player sees it: every file but LBK's own
function gameFiles(): Files {
  return Object.fromEntries(
    fs
      .readdirSync(state.game, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.relative(state.game, path.join(entry.parentPath, entry.name)))
      .filter((file) => !file.startsWith('.lbk-'))
      .map((file) => [
        file.split(path.sep).join('/'),
        fs.readFileSync(path.join(state.game, file), 'utf8'),
      ])
  );
}

const GAME = {
  id: 'game-1',
  version: '1.0.0',
  archive_path: 'text.zip',
  voice_archive_path: 'voice.zip',
  license_only: false,
} as Game;

function install({
  backup = true,
  voice = false,
  archive = 'text.zip',
  voiceArchive = 'voice.zip',
} = {}) {
  const game = { ...GAME, archive_path: archive, voice_archive_path: voiceArchive };
  const options: InstallOptions = {
    createBackup: backup,
    installText: true,
    installVoice: voice,
    installAchievements: false,
    installSteamArtwork: false,
    platform: 'steam',
  };
  return installTranslation(game, options, state.game);
}

// Built archives by name; the server answers from here, so no file path comes from a request
const zips = new Map<string, Buffer>();

const server = http.createServer((request, response) => {
  const body = zips.get((request.url ?? '').slice(1));
  if (!body) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Length': body.length }).end(body);
});

beforeAll(async () => {
  state.root = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-install-cycle-'));
  const sevenZip = bundled7z();
  for (const [name, files] of Object.entries(sevenZip ? ARCHIVES : {})) {
    const stage = path.join(state.root, 'zips', `${name}-stage`);
    write(stage, files);
    const zip = path.join(state.root, 'zips', name);
    execFileSync(sevenZip as string, ['a', '-tzip', zip, '.'], {
      cwd: stage,
      stdio: 'ignore',
    });
    zips.set(name, fs.readFileSync(zip));
  }
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  state.port = (server.address() as AddressInfo).port;
});

afterAll(() => {
  server.close();
  fs.rmSync(state.root, { recursive: true, force: true });
});

beforeEach((context) => {
  const run = path.join(state.root, 'runs', context.task.id);
  state.game = path.join(run, 'game');
  state.userData = path.join(run, 'user-data');
  state.lockedFile = '';
  state.failedCopy = '';
  fs.mkdirSync(state.userData, { recursive: true });
  write(state.game, ORIGINALS);
});

describe.skipIf(!bundled7z())(
  'a translation installed and removed with the real installer',
  () => {
    it('leaves the game as it was after two installs', async () => {
      await install();
      await install();

      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });

    it('brings the originals back after a reinstall with backups turned off', async () => {
      await install();
      await install({ backup: false });

      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });

    it('brings the original back at once when the voice in a subfolder is removed', async () => {
      await install({ voice: true });

      await removeComponents(GAME, { voice: true }, undefined);

      expect(gameFiles()).toEqual({
        ...ORIGINALS,
        'Data/a.pak': 'A-UA',
        'Data/new.pak': 'NEW-UA',
      });
    });

    it('keeps the record and the backups when a file is in use, so removing again finishes', async () => {
      await install();
      state.lockedFile = path.join(state.game, 'Data', 'new.pak');

      await expect(uninstallTranslation(GAME)).rejects.toThrow(
        t('uninstall.filesInUse', { files: path.join('Data', 'new.pak') })
      );
      state.lockedFile = '';
      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });

    it('brings the originals back for a record a released launcher wrote with hasBackup: false', async () => {
      await install();
      for (const record of [
        path.join(state.game, '.lbk-translation.json'),
        path.join(state.userData, 'installation-cache', `${GAME.id}.json`),
      ]) {
        const info = JSON.parse(fs.readFileSync(record, 'utf8'));
        fs.writeFileSync(record, JSON.stringify({ ...info, hasBackup: false }));
      }

      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });

    it('keeps an original a game update put back between a reinstall without backups and one with them', async () => {
      await install();
      await install({ backup: false, archive: 'text-exe.zip' });
      write(state.game, { 'game.exe': 'EXE' });
      await install({ archive: 'text-exe.zip' });

      await uninstallTranslation(GAME);

      expect(gameFiles()['game.exe']).toBe('EXE');
    });

    it('leaves a file the text also ships to the removal of the translation', async () => {
      await install({ voice: true, voiceArchive: 'voice-shared.zip' });

      await removeComponents(GAME, { voice: true }, undefined);
      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });

    it('runs a voice removal that failed while restoring again without losing an original', async () => {
      await install({ voice: true });
      state.failedCopy = path.join(state.game, 'Data', 'sounds', 'b.pak');

      await expect(removeComponents(GAME, { voice: true }, undefined)).rejects.toThrow();
      await removeComponents(GAME, { voice: true }, undefined);
      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });

    it('is not blocked by a directory a foreign record lists', async () => {
      await install();
      fs.mkdirSync(path.join(state.game, 'Data', 'extra'));
      for (const record of [
        path.join(state.game, '.lbk-translation.json'),
        path.join(state.userData, 'installation-cache', `${GAME.id}.json`),
      ]) {
        const info = JSON.parse(fs.readFileSync(record, 'utf8'));
        info.components.text.files.push(path.join('Data', 'extra'));
        fs.writeFileSync(record, JSON.stringify(info));
      }

      await uninstallTranslation(GAME);

      expect(gameFiles()).toEqual(ORIGINALS);
    });
  }
);
