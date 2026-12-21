import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@/shared/i18n/i18n';
import { handleInstallationError } from './error-handler';
import { CancelledByPlayerError, NetworkError } from './errors';

const log = {
  log: vi.spyOn(console, 'log').mockImplementation(() => undefined),
  warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
  error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
};

const dirs = { game: '' };

beforeEach(() => {
  dirs.game = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-error-handler-'));
  fs.writeFileSync(path.join(dirs.game, 'locale.pak'), 'game');
});

afterEach(() => {
  vi.clearAllMocks();
  fs.chmodSync(dirs.game, 0o755);
  fs.rmSync(dirs.game, { recursive: true, force: true });
});

// How a step reports a failed copy into the game folder: its own message, the errno as the cause
function copyFailure(code: string): Error {
  const target = path.join(dirs.game, 'locale.pak');
  const cause = Object.assign(new Error(`${code}: copyfile -> '${target}'`), {
    code,
    dest: target,
  });
  return new Error(t('installFailure.copyFailed', { error: cause.message }), { cause });
}

const callsPerLevel = () =>
  Object.fromEntries(
    Object.entries(log).map(([name, spy]) => [name, spy.mock.calls.length])
  );

// console.error in main becomes a Sentry event, so only a real failure may reach it
describe('handleInstallationError', () => {
  it.each<[string, () => Error, keyof typeof log]>([
    ['a cancel by the player', () => new CancelledByPlayerError(), 'log'],
    ['a declined installer', () => new CancelledByPlayerError('declined'), 'log'],
    ['the player going offline', () => new NetworkError('offline', true), 'warn'],
    ['a download failing on the network', () => new NetworkError('reset'), 'error'],
    ['a failed extraction', () => new Error('7z exited with 2'), 'error'],
    ['a game file the running game holds', () => copyFailure('EBUSY'), 'warn'],
  ])('logs %s once, at %s', async (_label, error, level) => {
    await expect(handleInstallationError(error())).rejects.toThrow();

    expect(callsPerLevel()).toEqual({ log: 0, warn: 0, error: 0, [level]: 1 });
  });

  it.each<[string, string, () => void, string]>([
    ['a file the game holds', 'EBUSY', () => undefined, t('installFailure.filesInUse')],
    [
      'a file Windows refuses in a folder that is writable',
      'EPERM',
      () => undefined,
      t('installFailure.filesInUse'),
    ],
    [
      'a read-only file',
      'EPERM',
      () => fs.chmodSync(path.join(dirs.game, 'locale.pak'), 0o444),
      t('installFailure.permission'),
    ],
  ])('explains %s without the system error', async (_label, code, setUp, message) => {
    setUp();

    await expect(handleInstallationError(copyFailure(code))).rejects.toThrow(message);
  });

  // Root writes anywhere, so the folder cannot refuse it
  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'explains a game folder the player may not write to',
    async () => {
      fs.chmodSync(dirs.game, 0o555);

      await expect(handleInstallationError(copyFailure('EACCES'))).rejects.toThrow(
        t('installFailure.permission')
      );
    }
  );
});
