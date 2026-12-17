import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleInstallationError } from './error-handler';
import { CancelledByPlayerError, NetworkError } from './errors';

const log = {
  log: vi.spyOn(console, 'log').mockImplementation(() => undefined),
  warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
  error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
};

afterEach(() => {
  vi.clearAllMocks();
});

// console.error in main becomes a Sentry event, so only a real failure may reach it
describe('handleInstallationError', () => {
  it.each<[string, Error, keyof typeof log]>([
    ['a cancel by the player', new CancelledByPlayerError(), 'log'],
    ['a declined installer', new CancelledByPlayerError('declined'), 'log'],
    ['the player going offline', new NetworkError('offline', true), 'warn'],
    ['a download failing on the network', new NetworkError('reset'), 'error'],
    ['a failed extraction', new Error('7z exited with 2'), 'error'],
  ])('logs %s once, at %s', (_label, error, level) => {
    expect(() => handleInstallationError(error)).toThrow();

    expect(
      Object.fromEntries(
        Object.entries(log).map(([name, spy]) => [name, spy.mock.calls.length])
      )
    ).toEqual({ log: 0, warn: 0, error: 0, [level]: 1 });
  });
});
