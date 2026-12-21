import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openRequest } from './openRequest';

const electronAPI = {
  findDeepLinkGameId: vi.fn<() => Promise<string | null>>(),
  openLinkInApp: vi.fn(() => Promise.resolve()),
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
    expect(electronAPI.openLinkInApp).not.toHaveBeenCalled();
  });

  it('opens the store when the catalog does not have the translation yet', async () => {
    electronAPI.findDeepLinkGameId.mockResolvedValue(null);

    await openRequest({ translation: TRANSLATION, storeUrl: STEAM }, navigate);

    expect(navigate).not.toHaveBeenCalled();
    expect(electronAPI.openLinkInApp).toHaveBeenCalledWith(STEAM);
  });

  it('opens the store without a translation', async () => {
    await openRequest({ translation: null, storeUrl: STEAM }, navigate);

    expect(electronAPI.openLinkInApp).toHaveBeenCalledWith(STEAM);
  });

  it('does nothing without a translation or a store', async () => {
    await openRequest({ translation: null, storeUrl: null }, navigate);

    expect(navigate).not.toHaveBeenCalled();
    expect(electronAPI.openLinkInApp).not.toHaveBeenCalled();
  });
});
