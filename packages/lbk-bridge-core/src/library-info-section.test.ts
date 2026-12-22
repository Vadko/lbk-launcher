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
    extendInfoSection(mounted, blockFor);
    expect(mounted.props.children).toBe(activity.children);
    expect(create(info).props.children).toEqual([BLOCK, info.children]);
  });

  it.each<[string, { children: unknown }]>([
    ['of a game without translations', props('info', 20)],
    ['of an unknown shape', { ...props('info'), children: 'text' }],
  ])('leaves the tab %s alone', (_case, value) => {
    const mounted = makeSection()(value);
    extendInfoSection(mounted, blockFor);
    expect(mounted.props).toBe(value);
  });
});

describe('sectionsWithLinks', () => {
  const link = (fiber: unknown) => ({ __reactFiber$test: fiber }) as unknown as Element;
  const documentOf = (...links: Element[]) =>
    ({ querySelectorAll: () => links }) as unknown as Document;

  it('finds the section a link sits in, however deep', () => {
    const instance = makeSection()(props('activity'));
    let fiber: object = { memoizedProps: instance.props, stateNode: instance };
    for (let i = 0; i < 50; i += 1) {
      fiber = { memoizedProps: {}, stateNode: null, return: fiber };
    }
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
