import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({
  connected: true,
  write: vi.fn(),
  invoke: vi.fn(() => Promise.resolve({ news: 1 })),
}));

vi.mock('./steam-bridge-server/bridge-server', () => ({
  isPluginConnected: () => env.connected,
  invokeViaPlugin: env.invoke,
}));
vi.mock('./utils/plugin-data', () => ({ writeBridgePluginData: env.write }));
vi.mock('./utils/theme', () => ({
  resolveResource: (name: string) => `${process.cwd()}/resources/${name}`,
}));

const { appEvents } = await import('./app-events');
const { i18n } = await import('@/shared/i18n/i18n');
const { startSteamLbkPage } = await import('./steam-lbk-page');

startSteamLbkPage();
await vi.waitFor(() => expect(env.write).toHaveBeenCalledOnce());
const [first] = env.write.mock.calls;

beforeEach(() => {
  vi.clearAllMocks();
  env.connected = true;
});

describe("the file of LBK's page", () => {
  it('is written at startup with the real picture and changelog', () => {
    expect(first[0]).toBe('lbk-page.json');
    expect(first[1].image).toMatch(/^data:image\/jpeg;base64,.{1000}/);
    expect(first[1].image.length).toBeLessThan(100_000);
    expect(first[1].news.length).toBeGreaterThan(0);
  });

  it('is written again only when the language really changed', async () => {
    appEvents.emit('language-changed');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(env.write).not.toHaveBeenCalled();
    await i18n.changeLanguage('en');
    appEvents.emit('language-changed');
    await vi.waitFor(() => expect(env.invoke).toHaveBeenCalledWith('lbkPageReload', {}));
    expect(env.write).toHaveBeenCalledOnce();
    await i18n.changeLanguage('uk');
  });

  it('is reloaded by a plugin that connects', async () => {
    appEvents.emit('plugin-connection', true);
    await vi.waitFor(() => expect(env.invoke).toHaveBeenCalledWith('lbkPageReload', {}));
  });
});
