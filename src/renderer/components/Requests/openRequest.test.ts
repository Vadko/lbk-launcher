import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openRequest } from './openRequest';

const electronAPI = {
  findDeepLinkGameId: vi.fn<() => Promise<string | null>>(),
  openAppLink: vi.fn(() => Promise.resolve()),
  openExternal: vi.fn(() => Promise.resolve()),
};
const navigate = vi.fn();

const STEAM = 'https://store.steampowered.com/app/504230';
const TRANSLATION = { slug: 'celeste', team: 'A, B', progress: 1, raised: 1, goal: 2 };

beforeEach(() => {
  vi.stubGlobal('window', { electronAPI });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('openRequest', () => {
  it("opens the translation's page", async () => {
    electronAPI.findDeepLinkGameId.mockResolvedValue('g1');

    await openRequest({ translation: TRANSLATION, storeUrl: STEAM }, navigate);

    expect(electronAPI.findDeepLinkGameId).toHaveBeenCalledWith('celeste', 'A, B');
    expect(navigate).toHaveBeenCalledWith('/game/g1');
    expect(electronAPI.openAppLink).not.toHaveBeenCalled();
  });

  it('opens the store when the catalog does not have the translation yet', async () => {
    electronAPI.findDeepLinkGameId.mockResolvedValue(null);

    await openRequest({ translation: TRANSLATION, storeUrl: STEAM }, navigate);

    expect(navigate).not.toHaveBeenCalled();
    expect(electronAPI.openAppLink).toHaveBeenCalledWith('steam', STEAM);
  });

  it.each([
    ['Steam', STEAM, 'steam'],
    ['Epic', 'https://store.epicgames.com/en-US/p/celeste', 'epic'],
  ])("opens a %s page in the store's app", async (_label, storeUrl, app) => {
    await openRequest({ translation: null, storeUrl }, navigate);

    expect(electronAPI.openAppLink).toHaveBeenCalledWith(app, storeUrl);
  });

  it('opens any other store in the browser', async () => {
    const storeUrl = 'https://www.gog.com/en/game/celeste';

    await openRequest({ translation: null, storeUrl }, navigate);

    expect(electronAPI.openExternal).toHaveBeenCalledWith(storeUrl);
  });
});
