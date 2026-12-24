/* eslint-disable no-restricted-syntax -- a Cyrillic team name is what the link has to encode */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LbkShortcut } from './lbk-shortcut';
import { createOpener } from './open-in-lbk';
import { createOpenRequests } from './open-requests';
import type { PluginFrame } from './protocol';

const entry = { id: 'id-1', slug: 'the game', team: 'Команда, Друга', info: '' };
const SITE = `https://lbklauncher.com/open/the%20game/${encodeURIComponent('Команда, Друга')}`;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function setup(shortcut: LbkShortcut | null = null) {
  const requests = createOpenRequests(globalThis);
  const sent: PluginFrame[] = [];
  const openBrowser = vi.fn();
  const open = createOpener({ requests, shortcut, openBrowser });
  return { requests, sent, openBrowser, open };
}

describe('opening a translation', () => {
  it('leaves the browser alone once LBK answers', async () => {
    const { requests, sent, openBrowser, open } = setup();
    requests.attach((frame) => sent.push(frame));
    const done = open(entry);
    expect(sent).toEqual([{ t: 'open', id: 1, gameId: 'id-1' }]);
    requests.opened(1);
    await done;
    expect(openBrowser).not.toHaveBeenCalled();
  });

  it('opens the game page of the site when the team has no name', async () => {
    const { openBrowser, open } = setup();
    await open({ ...entry, team: '' });
    expect(openBrowser).toHaveBeenCalledExactlyOnceWith(
      'https://lbklauncher.com/games/the%20game'
    );
  });

  it('opens the site at once without a connection', async () => {
    const { openBrowser, open } = setup();
    await open(entry);
    expect(openBrowser).toHaveBeenCalledExactlyOnceWith(SITE);
  });

  it('opens the site when LBK stays silent, and after an answer to another request', async () => {
    const { requests, openBrowser, open } = setup();
    requests.attach(() => undefined);
    const done = open(entry);
    requests.opened(99);
    await vi.advanceTimersByTimeAsync(1499);
    expect(openBrowser).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(openBrowser).toHaveBeenCalledOnce();
  });

  it('opens the site at once when LBK disconnects meanwhile', async () => {
    const { requests, openBrowser, open } = setup();
    requests.attach(() => undefined);
    const done = open(entry);
    requests.detach();
    await done;
    expect(openBrowser).toHaveBeenCalledOnce();
  });

  it('ignores a second click while the first waits, and takes the next one', async () => {
    const { requests, sent, open } = setup();
    requests.attach((frame) => sent.push(frame));
    const first = open(entry);
    await open(entry);
    expect(sent).toHaveLength(1);
    requests.opened(1);
    await first;
    const next = open(entry);
    expect(sent).toHaveLength(2);
    requests.opened(2);
    await next;
  });

  it('starts LBK from its shortcut and asks once it connects', async () => {
    const shortcut = { launch: vi.fn(() => true), focus: vi.fn() };
    const { requests, sent, openBrowser, open } = setup(shortcut);
    await open(entry);
    await open({ ...entry, id: 'id-2' });
    expect(openBrowser).not.toHaveBeenCalled();
    expect(requests.expectsConnection()).toBe(true);
    await vi.advanceTimersByTimeAsync(20_000);
    requests.attach((frame) => sent.push(frame));
    expect(sent).toEqual([{ t: 'open', id: 1, gameId: 'id-2' }]);
    expect(requests.expectsConnection()).toBe(false);
  });

  it('forgets the game when LBK connects too late', async () => {
    const shortcut = { launch: () => true, focus: vi.fn() };
    const { requests, sent, open } = setup(shortcut);
    await open(entry);
    await vi.advanceTimersByTimeAsync(60_000);
    requests.attach((frame) => sent.push(frame));
    expect(sent).toEqual([]);
  });

  it('opens the site when the library has no LBK shortcut', async () => {
    const { openBrowser, open } = setup({ launch: () => false, focus: vi.fn() });
    await open(entry);
    expect(openBrowser).toHaveBeenCalledExactlyOnceWith(SITE);
  });

  it.each([
    ['in Game Mode', true, 1],
    ['elsewhere', undefined, 0],
  ])('lets Steam bring LBK to the front %s', async (_case, gameMode, times) => {
    const shortcut = { launch: vi.fn(() => true), focus: vi.fn() };
    const { requests, openBrowser, open } = setup(shortcut);
    requests.attach(() => undefined);
    const done = open(entry);
    requests.opened(1, gameMode);
    await done;
    expect(shortcut.focus).toHaveBeenCalledTimes(times);
    expect(shortcut.launch).not.toHaveBeenCalled();
    expect(openBrowser).not.toHaveBeenCalled();
  });
});
