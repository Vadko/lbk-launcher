import { describe, expect, it, vi } from 'vitest';

vi.mock('@/main/game-detector/steam', () => ({ getSteamPath: () => null }));

const { loaderTooOld } = await import('./decky-loader-version');

const VITE =
  '<!doctype html><html><head><title>SharedJSContext</title><link rel="modulepreload" href="/chunk~f025431ab0.js"><script type="module" src="/library.js?contenthash=U-QAYmgs"></script></head></html>';
const WEBPACK =
  '<!doctype html><html><head><title>SharedJSContext</title><script defer="defer" src="/library.js"></script></head></html>';

describe('loaderTooOld', () => {
  it.each([
    ['Decky 3 on the Vite Steam UI', 'v3.2.10', VITE, true],
    ['the last Decky 3', 'v3.3.1', VITE, true],
    ['Decky 4', 'v4.0.0', VITE, false],
    ['a Decky 4 prerelease', 'v4.0.0-pre1', VITE, false],
    ['a later Decky', 'v4.1.0', VITE, false],
    ['Decky 3 on the webpack Steam UI', 'v3.2.10', WEBPACK, false],
    ['a version the installer could not name', 'null', VITE, false],
    ['a version file missing during an update', null, VITE, false],
    ['an unreadable Steam UI', 'v3.2.10', null, false],
  ])('%s', (_label, version, indexHtml, expected) => {
    expect(loaderTooOld(version, indexHtml)).toBe(expected);
  });
});
