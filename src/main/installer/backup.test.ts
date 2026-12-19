import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game, InstallationInfo } from '@/shared/types';

const state = vi.hoisted(() => ({ root: '', userData: '', game: '' }));

vi.mock('electron', () => ({ app: { getPath: () => state.userData } }));
vi.mock('@/main/installer/cache', async () => {
  const { findInstallationInfoFile } = await import('@/main/installer/installation-info');
  const read = (gamePath: string): InstallationInfo | null => {
    const file = findInstallationInfoFile(gamePath);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  };
  return {
    readInstallationInfo: read,
    checkInstallation: () => read(state.game),
    deleteCachedInstallationInfo: vi.fn(),
    saveInstallationInfo: vi.fn(),
  };
});
vi.mock('@/main/achievements', () => ({ syncAchievementsToPlugin: vi.fn() }));
vi.mock('@/main/achievements/install', () => ({ removeInstalledAchievements: vi.fn() }));
vi.mock('@/main/utils/steam-artwork', () => ({ removeSteamArtwork: vi.fn() }));
vi.mock('@/main/wine/bottle-steam', () => ({ artworkTargetForGame: vi.fn() }));
vi.mock('@/main/installer/mac-codesign', () => ({
  resignMacBundles: () => Promise.resolve(true),
}));
vi.mock('@/main/installer/platform', () => ({ runUninstaller: vi.fn() }));
vi.mock('@/main/installer/remove-steam-launch-options', () => ({
  removeSteamLaunchOptions: vi.fn(),
}));

vi.spyOn(console, 'log').mockImplementation(() => undefined);

const { backupOriginals } = await import('./backup');
const { readInstallationInfo } = await import('./cache');
const { droppedFiles, revertDroppedFiles } = await import('./dropped-files');
const { copyDirectory } = await import('./files');
const { recordedFiles } = await import('./installation-info');
const { uninstallTranslation } = await import('./uninstall');

type Files = Record<string, string>;

function write(dir: string, files: Files): void {
  for (const [file, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), body);
  }
}

function contents(dir: string): Files {
  if (!fs.existsSync(dir)) {
    return {};
  }
  return Object.fromEntries(
    fs
      .readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name))
      .map((file) => [
        path.relative(dir, file).split(path.sep).join('/'),
        fs.readFileSync(file, 'utf8'),
      ])
  );
}

const gameFiles = () =>
  Object.fromEntries(
    Object.entries(contents(state.game)).filter(([file]) => !file.startsWith('.lbk-'))
  );

// The file-based steps of installTranslation, with the real helpers it calls
async function install(
  archive: Files,
  { recordFile = '.lbk-translation.json', createBackup = true } = {}
): Promise<void> {
  const files = Object.keys(archive).map((file) => path.normalize(file));
  const previous = readInstallationInfo(state.game);
  const existing = previous
    ? (
        await revertDroppedFiles(
          state.game,
          previous,
          droppedFiles(
            state.game,
            previous,
            { installText: true, installVoice: false },
            files
          )
        )
      ).record
    : null;
  if (createBackup) {
    await backupOriginals(
      state.game,
      files,
      new Set(
        existing?.hasBackup === false
          ? []
          : recordedFiles(existing).map((file) => path.normalize(file))
      )
    );
  }
  const extracted = fs.mkdtempSync(path.join(state.root, 'extract-'));
  write(extracted, archive);
  await copyDirectory(extracted, state.game);
  fs.rmSync(path.join(state.game, '.lbk-translation.json'), { force: true });
  fs.writeFileSync(
    path.join(state.game, recordFile),
    JSON.stringify({
      gameId: 'g',
      version: '1',
      installedAt: '2026-01-01T00:00:00.000Z',
      gamePath: state.game,
      hasBackup: createBackup,
      installedFiles: files,
      components: { text: { installed: true, files } },
    })
  );
}

const uninstall = () => uninstallTranslation({ id: 'g' } as Game);

const ORIGINALS = { 'game.exe': 'EXE', 'data/locale.pak': 'ORIGINAL' };
const V1 = { 'data/locale.pak': 'UA-1', 'data/ua.pak': 'ADDED-1' };

beforeEach(() => {
  state.root = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-backup-'));
  state.game = path.join(state.root, 'game');
  state.userData = path.join(state.root, 'user-data');
  fs.mkdirSync(path.join(state.userData, 'installation-cache'), { recursive: true });
  write(state.game, ORIGINALS);
});

afterEach(() => {
  fs.rmSync(state.root, { recursive: true, force: true });
});

describe('a reinstalled translation', () => {
  it('backs up only the game files it replaces, never its own', async () => {
    await install(V1);
    await install(V1);

    expect(contents(path.join(state.game, '.lbk-backup'))).toEqual({
      'data/locale.pak': 'ORIGINAL',
    });
  });

  it.each<[string, Files[]]>([
    ['installed twice', [V1, V1]],
    [
      'updated to a version that also replaces game.exe',
      [V1, { ...V1, 'game.exe': 'UA-EXE' }],
    ],
    [
      'updated to a version that drops its added file',
      [V1, V1, { 'data/locale.pak': 'UA-3' }],
    ],
  ])('leaves the game as it was once removed after being %s', async (_name, versions) => {
    for (const archive of versions) {
      await install(archive);
    }

    await uninstall();

    expect(gameFiles()).toEqual(ORIGINALS);
    expect(fs.existsSync(path.join(state.game, '.lbk-backup'))).toBe(false);
  });

  it('restores an original an older launcher kept as <file>_backup', async () => {
    write(state.game, {
      'data/locale.pak': 'UA-OLD',
      'data/locale.pak_backup': 'ORIGINAL',
    });
    await install(V1, { recordFile: '.littlebit-translation.json' });
    await install(V1);

    await uninstall();

    expect(gameFiles()).toEqual(ORIGINALS);
  });

  // Without its backups the record cannot tell its files from an original a game update put back, so all are kept
  it('keeps an original a game update put back after an install without backups', async () => {
    await install(V1, { createBackup: false });
    write(state.game, { 'data/locale.pak': 'ORIGINAL-1.1' });
    await install(V1);

    await uninstall();

    expect(gameFiles()['data/locale.pak']).toBe('ORIGINAL-1.1');
  });

  it('keeps every original for a second try when the first removal fails on a locked file', async () => {
    await install({ 'game.exe': 'UA-EXE', 'data/locale.pak': 'UA-1' });
    const copyFile = fs.promises.copyFile;
    const locked = vi
      .spyOn(fs.promises, 'copyFile')
      .mockImplementation((from, to) =>
        String(to).endsWith(path.join('data', 'locale.pak'))
          ? Promise.reject(Object.assign(new Error('EBUSY'), { code: 'EBUSY' }))
          : copyFile(from, to)
      );
    await expect(uninstall()).rejects.toThrow();
    locked.mockRestore();

    await uninstall();

    expect(gameFiles()).toEqual(ORIGINALS);
    expect(fs.existsSync(path.join(state.game, '.lbk-backup'))).toBe(false);
  });
});
