import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SteamLibraryRow } from './db/steam-library-rows';

const env = vi.hoisted(() => ({
  rows: [] as unknown[],
  hideAi: false,
  connected: true,
  write: vi.fn(),
  invoke: vi.fn(() => Promise.resolve({ apps: 1 })),
  show: vi.fn(),
  send: vi.fn(),
  topmost: vi.fn(),
  windows: true,
  readRows: vi.fn(),
}));

vi.mock('./db/steam-library-rows', () => ({
  readSteamLibraryRows: (hideAi: boolean) => {
    env.readRows(hideAi);
    return env.rows;
  },
  isPublicGame: (id: string) => id === 'known',
}));
vi.mock('./steam-bridge-server/bridge-server', () => ({
  isPluginConnected: () => env.connected,
  invokeViaPlugin: env.invoke,
}));
vi.mock('./utils/plugin-data', () => ({ writeBridgePluginData: env.write }));
vi.mock('./utils/store-storage', () => ({ readHideAiTranslations: () => env.hideAi }));
vi.mock('./utils/platform', async (original) => ({
  ...(await original<typeof import('./utils/platform')>()),
  isWindows: () => env.windows,
}));
vi.mock('./window', () => ({
  showMainWindow: env.show,
  sendToReadyPage: env.send,
  getMainWindow: () => ({ setAlwaysOnTop: env.topmost }),
}));

vi.useFakeTimers();
const { appEvents } = await import('./app-events');
const { PluginBridgeError } = await import('./steam-bridge-server/protocol');
const { startSteamLibraryTranslations } = await import('./steam-library-translations');

const row = (likes: number): SteamLibraryRow => ({
  appId: 10,
  id: 'known',
  slug: 'game',
  team: 'Team',
  status: 'completed',
  kind: 'regular',
  translation_progress: 100,
  editing_progress: 100,
  downloads: 0,
  ai: null,
  likes,
});
const settle = () => vi.advanceTimersByTimeAsync(5000);

const counter = { likes: 0 };
beforeEach(async () => {
  env.rows = [row(++counter.likes)];
  env.connected = true;
  startSteamLibraryTranslations();
  appEvents.emit('catalog-changed');
  await settle();
  vi.clearAllMocks();
});

describe('Steam library translations', () => {
  it.each(['catalog-changed', 'hide-ai-changed', 'language-changed'] as const)(
    'writes the file and reloads the plugin on %s',
    async (event) => {
      env.rows = [row(++counter.likes)];
      appEvents.emit(event);
      await settle();
      expect(env.write).toHaveBeenCalledExactlyOnceWith(
        'translations.json',
        expect.objectContaining({ v: 1 })
      );
      expect(env.invoke).toHaveBeenCalledWith('translationsReload', {});
    }
  );

  it('writes nothing when nothing changed', async () => {
    appEvents.emit('counters-changed', []);
    await settle();
    expect(env.readRows).toHaveBeenCalled();
    expect(env.write).not.toHaveBeenCalled();
    expect(env.invoke).not.toHaveBeenCalled();
  });

  it('writes counters at once, then every half an hour, and the catalog without waiting', async () => {
    const halfHour = 30 * 60_000;
    const count = async (event: 'counters-changed' | 'catalog-changed') => {
      env.rows = [row(++counter.likes)];
      if (event === 'counters-changed') {
        appEvents.emit(event, []);
      } else {
        appEvents.emit(event);
      }
      await settle();
    };
    await vi.advanceTimersByTimeAsync(halfHour);
    await count('counters-changed');
    expect(env.write).toHaveBeenCalledTimes(1);

    await count('counters-changed');
    await count('counters-changed');
    expect(env.write).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(halfHour);
    expect(env.write).toHaveBeenCalledTimes(2);

    await count('counters-changed');
    expect(env.write).toHaveBeenCalledTimes(2);
    await count('catalog-changed');
    expect(env.write).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(halfHour);
    expect(env.write).toHaveBeenCalledTimes(3);
  });

  it('writes once for a burst of events, also without a plugin', async () => {
    env.connected = false;
    env.rows = [row(++counter.likes)];
    appEvents.emit('catalog-changed');
    appEvents.emit('counters-changed', []);
    await settle();
    expect(env.write).toHaveBeenCalledOnce();
    expect(env.invoke).not.toHaveBeenCalled();
  });

  it('reloads a plugin that connects', async () => {
    appEvents.emit('plugin-connection', true);
    await settle();
    expect(env.invoke).toHaveBeenCalledOnce();
  });

  it.each<[string, Error, number]>([
    ['stays quiet about an older plugin', new PluginBridgeError('outdated'), 0],
    ['reports any other failure', new Error('broken'), 1],
  ])('%s', async (_case, error, warnings) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    env.invoke.mockRejectedValueOnce(error);
    appEvents.emit('plugin-connection', true);
    await settle();
    expect(warn).toHaveBeenCalledTimes(warnings);
  });

  it('opens a known game and accepts the request', () => {
    const accept = vi.fn();
    appEvents.emit('steam-open-request', 'known', accept);
    expect(env.show).toHaveBeenCalled();
    expect(env.send).toHaveBeenCalledWith('navigate-to-game', { gameId: 'known' });
    expect(accept).toHaveBeenCalled();
  });

  it.each<[string, boolean, unknown[][]]>([
    ['raises LBK above Steam on Windows', true, [[true, 'screen-saver'], [false]]],
    ['leaves the window level alone elsewhere', false, []],
  ])('%s', (_case, windows, calls) => {
    env.windows = windows;
    appEvents.emit('steam-open-request', 'known', vi.fn());
    expect(env.topmost.mock.calls).toEqual(calls);
  });

  it('ignores an unknown game', () => {
    const accept = vi.fn();
    appEvents.emit('steam-open-request', 'other', accept);
    expect(env.show).not.toHaveBeenCalled();
    expect(accept).not.toHaveBeenCalled();
  });
});
