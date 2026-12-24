/* eslint-disable no-restricted-syntax -- stand-ins for DOM elements and React fibers need the double cast */
import { describe, expect, it, vi } from 'vitest';
import { extendInfoSection, sectionsWithLinks } from './library-info-section';

const parent = { RegisterSection: () => undefined };
const content = (appid: number) => ({ props: { overview: { appid }, details: {} } });
const props = (name: string, appid = 10) => ({ name, parent, children: content(appid) });
const BLOCK = { block: true };
const blockFor = (appid: number) => (appid === 10 ? BLOCK : undefined);

// Each test needs its own prototype, as the patch lives on it.
function makeSection() {
  class Section {
    declare props: { children: unknown };
    forceUpdate = vi.fn();
  }
  return (value: { children: unknown }): Section => {
    const instance = new Section();
    instance.props = value;
    return instance;
  };
}

describe('extendInfoSection', () => {
  it("puts the block above Steam's own content of the info tab only", () => {
    const create = makeSection();
    const info = props('info');
    const activity = props('activity');
    const mounted = create(activity);
    extendInfoSection([mounted], blockFor);
    expect(mounted.props.children).toBe(activity.children);
    expect(create(info).props.children).toEqual([BLOCK, info.children]);
  });

  it.each<[string, { children: unknown }]>([
    ['of a game without translations', props('info', 20)],
    ['of an unknown shape', { ...props('info'), children: 'text' }],
  ])('leaves the tab %s alone', (_case, value) => {
    const mounted = makeSection()(value);
    extendInfoSection([mounted], blockFor);
    expect(mounted.props).toBe(value);
  });

  it('reaches a tab that is on screen already, also after a reload of the plugin', () => {
    const create = makeSection();
    const activity = create(props('activity'));
    const info = create(props('info'));
    const mounted = [activity, info, info] as const;
    extendInfoSection(mounted, blockFor)?.dispose();
    expect(info.props.children).not.toBeInstanceOf(Array);
    info.forceUpdate.mockClear();
    const patch = extendInfoSection(mounted, blockFor);
    expect(info.props.children).toHaveLength(2);
    expect(info.forceUpdate).toHaveBeenCalledOnce();
    patch?.refresh();
    expect(info.forceUpdate).toHaveBeenCalledTimes(2);
  });

  it('leaves a component of another class alone', () => {
    const other = makeSection()(props('info'));
    extendInfoSection([makeSection()(props('activity')), other], blockFor);
    expect(other.props.children).not.toBeInstanceOf(Array);
  });
});

describe('sectionsWithLinks', () => {
  const link = (fiber: unknown) => ({ __reactFiber$test: fiber }) as unknown as Element;
  const documentOf = (...links: Element[]) =>
    ({ querySelectorAll: () => links }) as unknown as Document;

  it('finds the section a link sits in, however deep', () => {
    const instance = makeSection()(props('activity'));
    const section = { memoizedProps: instance.props, stateNode: instance };
    const fiber = Array.from({ length: 50 }).reduce<object>(
      (parentFiber) => ({ memoizedProps: {}, stateNode: null, return: parentFiber }),
      section
    );
    const inside = link(fiber);
    expect(sectionsWithLinks(documentOf(link({}), inside))).toEqual([
      { instance, link: inside },
    ]);
  });

  it('finds nothing under components with other props', () => {
    const other = {
      memoizedProps: { name: 'info', children: null },
      stateNode: { forceUpdate: vi.fn() },
    };
    expect(sectionsWithLinks(documentOf(link(other)))).toEqual([]);
  });
});
