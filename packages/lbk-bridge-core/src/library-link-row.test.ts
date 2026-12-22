/* eslint-disable no-restricted-syntax -- stand-ins for DOM elements and React fibers need the double cast */
import { describe, expect, it, type Mock, vi } from 'vitest';
import { extendLinkRow, findLinkRow } from './library-link-row';

interface Props {
  links: { label: unknown; url: string }[];
  overview: { appid: number };
}

const STORE = { label: 'Store', url: 'https://store' };
const OURS = { label: 'Ours', url: 'https://ours' };
const props = (appid: number): Props => ({ links: [STORE], overview: { appid } });

// Each test needs its own prototype, as the patch lives on it.
function makeSteamRow() {
  class Row {
    declare props: unknown;
    declare forceUpdate: Mock<() => void>;
  }
  return {
    Row,
    // React assigns props after construction, which is what the accessor catches.
    create(value: unknown): Row {
      const instance = new Row();
      instance.forceUpdate = vi.fn<() => void>();
      instance.props = value;
      return instance;
    },
  };
}

const linksOf = (instance: { props: unknown }) => (instance.props as Props).links;
const linkFor = (appid: number) => (appid === 10 ? OURS : undefined);

describe('extendLinkRow', () => {
  it('adds the link to the mounted row and to later ones', () => {
    const { create } = makeSteamRow();
    const mounted = create(props(10));
    extendLinkRow({ instance: mounted }, linkFor);
    expect(linksOf(mounted)).toEqual([STORE, OURS]);
    expect(mounted.forceUpdate).toHaveBeenCalled();
    expect(linksOf(create(props(10)))).toEqual([STORE, OURS]);
    expect(linksOf(create(props(20)))).toEqual([STORE]);
  });

  it('answers with one object per props, so Steam sees no change between reads', () => {
    const { create } = makeSteamRow();
    const mounted = create(props(10));
    extendLinkRow({ instance: mounted }, linkFor);
    expect(mounted.props).toBe(mounted.props);
  });

  it('asks for the link again on refresh', () => {
    const { create } = makeSteamRow();
    const mounted = create(props(10));
    const links = new Map<number, typeof OURS>();
    const patch = extendLinkRow({ instance: mounted }, (appid) => links.get(appid));
    expect(linksOf(mounted)).toEqual([STORE]);
    links.set(10, OURS);
    patch?.refresh();
    expect(linksOf(mounted)).toEqual([STORE, OURS]);
  });

  it('gives mounted rows their own props back on dispose', () => {
    const { Row, create } = makeSteamRow();
    const mounted = create(props(10));
    const patch = extendLinkRow({ instance: mounted }, linkFor);
    const later = create(props(10));
    patch?.dispose();
    expect(linksOf(mounted)).toEqual([STORE]);
    expect(linksOf(later)).toEqual([STORE]);
    expect(Object.hasOwn(Row.prototype, 'props')).toBe(false);
    later.props = props(20);
    expect(linksOf(later)).toEqual([STORE]);
  });

  it("keeps Steam's links when building ours throws", () => {
    const { create } = makeSteamRow();
    const mounted = create(props(10));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    extendLinkRow({ instance: mounted }, () => {
      throw new Error('broken');
    });
    expect(linksOf(mounted)).toEqual([STORE]);
  });

  it('leaves a prototype alone that someone else has extended', () => {
    const { Row, create } = makeSteamRow();
    const mounted = create(props(10));
    Object.defineProperty(Row.prototype, 'props', {
      configurable: true,
      get: () => null,
    });
    expect(extendLinkRow({ instance: mounted }, linkFor)).toBeUndefined();
  });
});

describe('findLinkRow', () => {
  const region = (fiber: unknown) => ({ __reactFiber$test: fiber }) as unknown as Element;
  const documentOf = (...regions: Element[]) =>
    ({ querySelectorAll: () => regions }) as unknown as Document;

  it('finds the class component above a region by its props', () => {
    const instance = makeSteamRow().create(props(10));
    const row = { memoizedProps: instance.props, stateNode: instance };
    const el = region({ memoizedProps: {}, return: row });
    expect(findLinkRow(documentOf(region({}), el))).toEqual({ instance, region: el });
  });

  it.each<[string, unknown]>([
    ['no fiber', undefined],
    [
      'no overview',
      { memoizedProps: { links: [STORE] }, stateNode: { forceUpdate: vi.fn() } },
    ],
    ['no instance, as in Big Picture', { memoizedProps: props(10), stateNode: null }],
  ])('finds nothing with %s', (_case, fiber) => {
    expect(findLinkRow(documentOf(region(fiber)))).toBeUndefined();
  });
});
