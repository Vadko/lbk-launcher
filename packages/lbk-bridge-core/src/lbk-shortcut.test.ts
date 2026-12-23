import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLbkShortcut } from './lbk-shortcut';
import type { LibraryApp } from './steam-globals';

const LBK = { appid: 3000000000, display_name: 'LBK Launcher', gameid: '12884901888' };
const GAME = { appid: 10, display_name: 'LBK Launcher', gameid: '10' };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function setup(library: LibraryApp[], running: LibraryApp[] = []) {
  const RunGame = vi.fn();
  const RaiseWindowForGame = vi.fn();
  const SetRunningApp = vi.fn();
  const NavigateToRunningApp = vi.fn();
  const shortcut = createLbkShortcut({
    SteamClient: { Apps: { RunGame, RaiseWindowForGame } as never },
    SteamUIStore: { RunningApps: running, SetRunningApp, NavigateToRunningApp },
    collectionStore: { allGamesCollection: { allApps: library } } as never,
  });
  return { shortcut, RunGame, RaiseWindowForGame, SetRunningApp, NavigateToRunningApp };
}

describe('the LBK shortcut', () => {
  it('starts once for clicks in a row, and again later', async () => {
    const { shortcut, RunGame } = setup([GAME, LBK]);
    expect(shortcut.launch()).toBe(true);
    expect(shortcut.launch()).toBe(true);
    expect(RunGame).toHaveBeenCalledExactlyOnceWith(LBK.gameid, '', -1, 100);
    await vi.advanceTimersByTimeAsync(10_000);
    shortcut.launch();
    expect(RunGame).toHaveBeenCalledTimes(2);
  });

  it('is not there to start without a shortcut', () => {
    const { shortcut, RunGame } = setup([GAME]);
    expect(shortcut.launch()).toBe(false);
    expect(RunGame).not.toHaveBeenCalled();
  });

  it.each(['launch', 'focus'] as const)('resumes a running LBK on %s', (call) => {
    const env = setup([LBK], [GAME, LBK]);
    env.shortcut[call]();
    expect(env.NavigateToRunningApp).toHaveBeenCalledOnce();
    expect(env.SetRunningApp).toHaveBeenCalledExactlyOnceWith(LBK.appid);
    expect(env.RaiseWindowForGame).toHaveBeenCalledExactlyOnceWith(LBK.gameid);
    expect(env.RunGame).not.toHaveBeenCalled();
  });

  it('leaves another running game alone', () => {
    const env = setup([LBK], [GAME]);
    env.shortcut.focus();
    expect(env.NavigateToRunningApp).not.toHaveBeenCalled();
  });
});
