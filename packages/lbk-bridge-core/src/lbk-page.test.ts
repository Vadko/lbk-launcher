/* eslint-disable no-restricted-syntax -- a stand-in for Steam's window tree needs the double cast */
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLbkPage } from './lbk-page';
import { createLibrarySettings } from './library-settings';
import type { SteamGlobals } from './steam-globals';

const LBK = { appid: 3853102017, display_name: 'LBK Launcher' };
const GAME = { appid: 10, display_name: 'Game' };
const FILE = {
  v: 1,
  labels: {
    news: 'News',
    type: 'Update',
    more: 'More',
    toggle: 'Show',
    toggleHint: 'Hint',
  },
  links: [
    { label: 'Site', url: 'https://site' },
    { label: 'Donate', url: 'https://donate' },
  ],
  image: 'data:image/jpeg;base64,AA',
  news: [{ version: '1.0.0', date: 'today', title: 'Title', highlights: ['One'] }],
};

const lives: AbortController[] = [];
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  for (const life of lives.splice(0)) {
    life.abort();
  }
  vi.useRealTimers();
});

const rowProps = (overview: object) => ({ links: [] as unknown[], overview });
const sectionProps = (name: string, overview: object) => ({
  name,
  parent: { RegisterSection: () => undefined },
  children: { props: { overview } },
});

// Each test needs its own class, as the patch lives on it.
function steamWith<P extends object>(props: P) {
  class Base {}
  class Part extends Base {
    declare props: P;
    forceUpdate = vi.fn();
  }
  const create = (value: P): Part => {
    const part = new Part();
    part.props = value;
    return part;
  };
  const instance = create(props);
  const root = { child: { memoizedProps: props, stateNode: instance } };
  const el = {
    __reactFiber$t: {
      type: 'button',
      memoizedProps: { onActivate: () => undefined, children: createElement('i') },
      return: { stateNode: { current: root } },
    },
  };
  const steam = {
    SteamUIStore: {
      WindowStore: {
        SteamUIWindows: [
          {
            BrowserWindow: { document: { querySelectorAll: () => [el] } },
            History: { location: { pathname: '/library/app/3853102017' } },
          },
        ],
      },
    },
  } as unknown as SteamGlobals;
  return { steam, instance, create };
}

function load(steam: SteamGlobals, readJson: () => Promise<unknown>) {
  const life = new AbortController();
  lives.push(life);
  const settings = createLibrarySettings(undefined);
  const page = createLbkPage({ steam, readJson, signal: life.signal, settings });
  page.start();
  return { page, settings };
}
const file = () => Promise.resolve<unknown>(FILE);
const second = () => vi.advanceTimersByTimeAsync(1000);

describe("LBK's page", () => {
  it('adds the links on the desktop, and only there', async () => {
    const { steam, instance, create } = steamWith(rowProps(LBK));
    load(steam, file);
    await second();
    expect(instance.props.links).toHaveLength(2);
    expect(instance.props.links[1]).toEqual(FILE.links[1]);
    expect(create(rowProps(GAME)).props.links).toEqual([]);
  });

  it.each<[string, object]>([
    ['a renamed shortcut', { ...LBK, display_name: 'My LBK' }],
    ['a Steam game with its name', { ...LBK, appid: 10 }],
  ])('leaves %s alone', async (_case, overview) => {
    const { steam, instance } = steamWith(rowProps(overview));
    load(steam, file);
    await second();
    expect(instance.props.links).toEqual([]);
  });

  it('adds the block to the activity tab of Big Picture', async () => {
    const { steam, instance, create } = steamWith(sectionProps('activity', LBK));
    load(steam, file);
    await second();
    expect(instance.props.children).toHaveLength(2);
    for (const props of [sectionProps('info', LBK), sectionProps('activity', GAME)]) {
      expect(create(props).props.children).toBe(props.children);
    }
  });

  it('follows the switch while the page is open', async () => {
    const { steam, instance } = steamWith(rowProps(LBK));
    const { settings } = load(steam, file);
    await second();
    settings.setLbkPage(false);
    expect(instance.props.links).toEqual([]);
    settings.setShown(false);
    settings.setLbkPage(true);
    expect(instance.props.links).toHaveLength(2);
  });

  it('shows a file written while the page is open', async () => {
    const { steam, instance } = steamWith(rowProps(LBK));
    const readJson = vi.fn(file).mockResolvedValueOnce(null);
    const { page } = load(steam, readJson);
    await second();
    expect(instance.props.links).toEqual([]);
    await expect(page.ops.lbkPageReload({})).resolves.toEqual({ news: 1 });
    expect(instance.props.links).toHaveLength(2);
  });

  it('adds nothing when no link is usable', async () => {
    const { steam, instance } = steamWith(rowProps(LBK));
    load(steam, () => Promise.resolve({ ...FILE, links: [] }));
    await second();
    expect(instance.props.links).toEqual([]);
  });

  it('takes everything away on dispose', async () => {
    const { steam, instance } = steamWith(rowProps(LBK));
    const { page } = load(steam, file);
    await second();
    page.dispose();
    expect(instance.props.links).toEqual([]);
  });

  it('gives the labels before any game page was opened', async () => {
    const { page } = load({} as SteamGlobals, file);
    await expect(page.labels()).resolves.toEqual(FILE.labels);
  });
});
