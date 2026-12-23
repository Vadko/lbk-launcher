/* eslint-disable no-restricted-syntax -- a stand-in for Steam's window tree needs the double cast */
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLibrarySettings } from './library-settings';
import { createLibraryTranslations } from './library-translations';
import type { SteamGlobals } from './steam-globals';

const labels = {
  link: 'Patch',
  title: 'Title',
  open: 'Open',
  more: 'More',
  toggle: 'Show',
  toggleHint: 'Hint',
  unknownTeam: 'Unknown',
};
const FILE = {
  v: 1,
  labels,
  apps: { 10: [{ id: 'a', slug: 'game', team: 'Team', info: 'Done' }] },
};

class Base {}
class Row extends Base {
  declare props: { links: unknown[]; overview: { appid: number } };
  forceUpdate = vi.fn();
}

function steamWithPage(pathname: string) {
  const instance = new Row();
  instance.props = { links: [{ label: 'Store' }], overview: { appid: 10 } };
  const link = {
    __reactFiber$t: {
      type: 'button',
      memoizedProps: { onActivate: () => undefined, children: createElement('i') },
    },
  };
  const region = {
    __reactFiber$t: { memoizedProps: instance.props, stateNode: instance },
    querySelector: (): typeof link | null => link,
  };
  const page = { pathname };
  const steam = {
    SteamUIStore: {
      WindowStore: {
        SteamUIWindows: [
          {},
          {
            BrowserWindow: { document: { querySelectorAll: () => [region] } },
            History: { location: page },
          },
        ],
      },
    },
  } as unknown as SteamGlobals;
  return { steam, instance, page, region };
}

const lives: AbortController[] = [];
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  for (const life of lives.splice(0)) {
    life.abort();
  }
  Reflect.deleteProperty(Row.prototype, 'props');
  Reflect.deleteProperty(Section.prototype, 'props');
  vi.useRealTimers();
});

function load(
  steam: SteamGlobals,
  readJson: () => Promise<unknown>,
  settings = createLibrarySettings(undefined)
) {
  const life = new AbortController();
  lives.push(life);
  return createLibraryTranslations({
    steam,
    readJson,
    signal: life.signal,
    requests: { ask: () => Promise.resolve('opened'), askOnceConnected: vi.fn() },
    shortcut: null,
    settings,
  });
}

class Section extends Base {
  declare props: { name: string; children: unknown };
  forceUpdate = vi.fn();
}

// Big Picture has no link row; its links sit inside the section of a tab.
function bigPictureInfoTab() {
  const instance = new Section();
  const children = { props: { overview: { appid: 10 } } };
  const props = { name: 'info', parent: { RegisterSection: () => undefined }, children };
  instance.props = props;
  const link = {
    __reactFiber$t: {
      type: 'button',
      memoizedProps: { onActivate: () => undefined, children: createElement('i') },
      return: { memoizedProps: props, stateNode: instance },
    },
  };
  const document = {
    querySelectorAll: (selector: string) => (selector.includes('link') ? [link] : []),
  };
  const steam = {
    SteamUIStore: {
      WindowStore: {
        SteamUIWindows: [
          {
            BrowserWindow: { document },
            History: { location: { pathname: '/library/app/10/tab/GameInfo' } },
          },
        ],
      },
    },
  } as unknown as SteamGlobals;
  return { steam, instance };
}

describe('library translations', () => {
  it('shows the block in the Big Picture info tab, and follows the setting', async () => {
    const { steam, instance } = bigPictureInfoTab();
    const settings = createLibrarySettings(undefined);
    const library = load(steam, () => Promise.resolve(FILE), settings);
    library.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(instance.props.children).toHaveLength(2);
    settings.setShown(false);
    expect(instance.props.children).not.toBeInstanceOf(Array);
    settings.setShown(true);
    expect(instance.props.children).toHaveLength(2);
    library.dispose();
    expect(instance.props.children).not.toBeInstanceOf(Array);
  });

  it('waits for a game page, then adds the link', async () => {
    const { steam, instance, page } = steamWithPage('/library/home');
    const readJson = vi.fn(() => Promise.resolve<unknown>(FILE));
    load(steam, readJson).start();
    await vi.advanceTimersByTimeAsync(5000);
    expect(readJson).not.toHaveBeenCalled();
    expect(instance.props.links).toHaveLength(1);
    page.pathname = '/library/app/10';
    await vi.advanceTimersByTimeAsync(1000);
    expect(instance.props.links).toHaveLength(2);
  });

  it.each<[string, () => Promise<unknown>]>([
    ['is missing', () => Promise.resolve(null)],
    ['cannot be read', () => Promise.reject(new Error('gone'))],
  ])('adds the link after a reload when the file %s at first', async (_case, first) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { steam, instance } = steamWithPage('/library/app/10');
    const readJson = vi
      .fn<() => Promise<unknown>>()
      .mockImplementationOnce(first)
      .mockResolvedValue(FILE);
    const library = load(steam, readJson);
    library.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(instance.props.links).toHaveLength(1);
    await expect(library.ops.translationsReload({})).resolves.toEqual({ apps: 1 });
    expect(instance.props.links).toHaveLength(2);
  });

  it.each<[string, () => null]>([
    ['has no link yet', () => null],
    [
      'cannot be read',
      () => {
        throw new Error('window is closing');
      },
    ],
  ])('keeps looking when the first page %s, and warns once', async (_case, broken) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    warn.mockClear();
    const { steam, instance, region } = steamWithPage('/library/app/10');
    const usable = region.querySelector;
    region.querySelector = broken;
    load(steam, () => Promise.resolve(FILE)).start();
    await vi.advanceTimersByTimeAsync(3000);
    expect(instance.props.links).toHaveLength(1);
    expect(warn).toHaveBeenCalledOnce();
    region.querySelector = usable;
    await vi.advanceTimersByTimeAsync(1000);
    expect(instance.props.links).toHaveLength(2);
  });

  it('hides the link and brings it back as the setting changes', async () => {
    const { steam, instance } = steamWithPage('/library/app/10');
    const settings = createLibrarySettings(undefined);
    settings.setShown(false);
    load(steam, () => Promise.resolve(FILE), settings).start();
    await vi.advanceTimersByTimeAsync(1000);
    expect(instance.props.links).toHaveLength(1);
    instance.forceUpdate.mockClear();
    settings.setShown(true);
    expect(instance.props.links).toHaveLength(2);
    settings.setShown(false);
    expect(instance.props.links).toHaveLength(1);
    expect(instance.forceUpdate).toHaveBeenCalledTimes(2);
  });

  it('gives the labels before any game page was opened', async () => {
    const { steam } = steamWithPage('/library/home');
    const readJson = vi.fn(() => Promise.resolve<unknown>(FILE));
    const library = load(steam, readJson);
    await expect(library.labels()).resolves.toEqual(labels);
    await library.labels();
    expect(readJson).toHaveBeenCalledOnce();
  });

  it('gives no labels when the file cannot be read', async () => {
    const { steam } = steamWithPage('/library/home');
    const library = load(steam, () => Promise.reject(new Error('gone')));
    await expect(library.labels()).resolves.toBeUndefined();
  });

  it('takes the link away on dispose', async () => {
    const { steam, instance } = steamWithPage('/library/app/10');
    const library = load(steam, () => Promise.resolve(FILE));
    library.start();
    await vi.advanceTimersByTimeAsync(1000);
    library.dispose();
    expect(instance.props.links).toHaveLength(1);
  });

  it('leaves no listeners behind while it waits for a page', async () => {
    const { steam } = steamWithPage('/library/home');
    const library = load(steam, () => Promise.resolve(FILE));
    const listen = vi.spyOn(lives[0].signal, 'addEventListener');
    library.start();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(listen).not.toHaveBeenCalled();
  });

  it('stops looking once disposed', async () => {
    const { steam, instance, page } = steamWithPage('/library/home');
    load(steam, () => Promise.resolve(FILE)).start();
    lives[0].abort();
    page.pathname = '/library/app/10';
    await vi.advanceTimersByTimeAsync(3000);
    expect(instance.props.links).toHaveLength(1);
  });
});
