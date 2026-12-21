import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ cacheDir: '', checkForUpdates: vi.fn() }));

vi.mock('electron', () => ({
  app: { isPackaged: true, getName: () => 'lbk-launcher' },
  ipcMain: { handle: vi.fn() },
}));
vi.mock('electron-updater', () => ({
  autoUpdater: { checkForUpdates: state.checkForUpdates },
}));
vi.mock('electron-updater/out/AppAdapter', () => ({
  getAppCacheDir: () => state.cacheDir,
}));
vi.mock('@/main/portable-updater', () => ({}));
vi.mock('@/main/utils/platform', () => ({ isPortable: () => false }));
vi.mock('@/main/window', () => ({ getMainWindow: () => null }));

vi.spyOn(console, 'error').mockImplementation(() => undefined);

const { checkForUpdates, stopUpdateCheck } = await import('./auto-updater');

const INSTALLER = 'lbk-launcher-updater/installer.exe';
const PENDING = 'lbk-launcher-updater/pending/LBK-Launcher-win-Setup.exe';
const exists = (file: string) => fs.existsSync(path.join(state.cacheDir, file));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'clearInterval'] });
  state.cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-updater-'));
  for (const file of [INSTALLER, PENDING]) {
    fs.mkdirSync(path.dirname(path.join(state.cacheDir, file)), { recursive: true });
    fs.writeFileSync(path.join(state.cacheDir, file), 'exe');
  }
});

afterEach(() => {
  stopUpdateCheck();
  vi.useRealTimers();
  fs.rmSync(state.cacheDir, { recursive: true, force: true });
});

async function settle(): Promise<void> {
  await new Promise((resolve) => setImmediate(resolve));
  await fs.promises.readdir(state.cacheDir);
  await new Promise((resolve) => setImmediate(resolve));
}

describe('the downloaded update left in pending/', () => {
  it('goes once the first check finds nothing newer, the differential base stays', async () => {
    state.checkForUpdates.mockResolvedValue({ isUpdateAvailable: false });
    checkForUpdates();
    vi.advanceTimersByTime(3000);

    await vi.waitFor(() => expect(exists(path.dirname(PENDING))).toBe(false));
    expect(exists(INSTALLER)).toBe(true);
  });

  it.each<[string, () => Promise<unknown>]>([
    ['a newer version is out', () => Promise.resolve({ isUpdateAvailable: true })],
    ['the updater is inactive', () => Promise.resolve(null)],
    ['the check fails', () => Promise.reject(new Error('offline'))],
  ])('stays when %s', async (_name, check) => {
    state.checkForUpdates.mockImplementation(check);
    checkForUpdates();
    vi.advanceTimersByTime(3000);
    await settle();

    expect(exists(PENDING)).toBe(true);
  });

  it('stays on the later checks, which may run while it waits for the quit', async () => {
    state.checkForUpdates.mockResolvedValueOnce({ isUpdateAvailable: true });
    state.checkForUpdates.mockResolvedValue({ isUpdateAvailable: false });
    checkForUpdates();
    vi.advanceTimersByTime(1_800_000);
    await settle();

    expect(state.checkForUpdates).toHaveBeenCalledTimes(2);
    expect(exists(PENDING)).toBe(true);
  });
});
