import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { t } from '@/shared/i18n/i18n';
import { runInstaller } from './platform';

const mocks = vi.hoisted(() => ({ runProton: vi.fn() }));

vi.mock('electron', () => ({
  app: { getPath: () => os.tmpdir() },
  clipboard: { writeText: () => Promise.resolve() },
}));
vi.mock('@/main/installer/proton', () => ({ runProton: mocks.runProton }));
vi.mock('@/main/utils/platform', () => ({
  forCurrentOS: () => undefined,
  getPlatform: () => 'linux',
  isLinux: () => true,
  isWindows: () => false,
}));
vi.mock('@/main/wine/prefixes', () => ({ winePrefixRefOf: () => null }));
vi.mock('@/main/installer/cache', () => ({
  readInstallationInfo: () => null,
  saveInstallationInfo: () => Promise.resolve(),
}));
vi.mock('@/main/installer/wine-installer', () => ({}));
vi.mock('@/main/installer/game-prefix', () => ({
  gamePrefixEnv: () => Promise.resolve({}),
}));
vi.mock('@/main/installer/uninstall-registry', () => ({}));

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-proton-run-'));
fs.writeFileSync(path.join(DIR, 'install.bat'), '@echo off\r\n');

afterAll(() => {
  fs.rmSync(DIR, { recursive: true, force: true });
});

describe('runInstaller under Proton', () => {
  it.each([
    ['exit 0', 0, null],
    ['no exit code', null, null],
    ['exit 1', 1, t('installPlatform.notCompleted')],
    ['exit 2', 2, t('installPlatform.exitCode', { code: 2 })],
    ['exit 255', 255, t('installPlatform.exitCode', { code: 255 })],
  ])('%s', async (_case, code, failure) => {
    mocks.runProton.mockResolvedValue(code);
    const run = runInstaller(DIR, 'install.bat', undefined, '/proton/proton');
    if (failure === null) {
      await expect(run).resolves.toBeUndefined();
    } else {
      await expect(run).rejects.toThrow(failure);
    }
  });
});
