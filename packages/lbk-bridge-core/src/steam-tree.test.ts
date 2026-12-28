/* eslint-disable no-restricted-syntax -- stand-ins for DOM elements and React fibers need the double cast */
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { findNotice, focusableReact, mountedIn } from './steam-tree';

const LBK = { appid: 3853102017, display_name: 'LBK Launcher' };
const hasLinks = (props: unknown) =>
  typeof props === 'object' && props !== null && 'links' in props;

class Base {}
class Part extends Base {
  props = {};
  forceUpdate = vi.fn();
}

// The walk starts from any element React drew and goes through the live root.
function documentWith(tree: object, element: object = {}) {
  const root = { memoizedProps: null, child: tree };
  const top = { stateNode: { current: root } };
  const el = { __reactFiber$t: { memoizedProps: {}, return: top, ...element } };
  return { querySelectorAll: () => [{}, el] } as unknown as Document;
}

describe('steam tree', () => {
  it('finds a component that drew nothing', () => {
    const row = new Part();
    const tree = {
      memoizedProps: {},
      sibling: { memoizedProps: { links: [] }, stateNode: row, child: null },
    };
    expect(mountedIn(documentWith(tree), hasLinks)).toEqual([row]);
  });

  it('skips components without an instance', () => {
    const tree = { memoizedProps: { links: [] }, stateNode: null };
    expect(mountedIn(documentWith(tree), hasLinks)).toEqual([]);
  });

  it('finds nothing in a document React has not drawn', () => {
    const empty = { querySelectorAll: () => [{}] } as unknown as Document;
    expect(mountedIn(empty, hasLinks)).toEqual([]);
  });

  it.each<[string, object, boolean]>([
    ["LBK's own page", { overview: LBK }, true],
    ['another shortcut', { overview: { ...LBK, display_name: 'Other' } }, false],
    ['a Steam game of that name', { overview: { ...LBK, appid: 10 } }, false],
    ['a component with more props', { overview: LBK, details: {} }, false],
  ])('looks for the notice on %s', (_case, memoizedProps, found) => {
    const element = { before: vi.fn(), style: {} };
    const tree = {
      memoizedProps,
      stateNode: new Part(),
      child: { memoizedProps: {}, stateNode: null, child: { stateNode: element } },
    };
    expect(findNotice(documentWith(tree))).toBe(found ? element : undefined);
  });

  // All a shortcut's page offers when the library's list has no headers.
  it("takes Steam's React from a game in the list", () => {
    const Focusable = () => null;
    const document = documentWith({
      memoizedProps: {},
      child: {
        type: Focusable,
        memoizedProps: { onButtonDown: undefined, children: createElement('i') },
      },
    });
    expect(focusableReact(document, new Part())).toMatchObject({ Focusable });
  });

  it.each<[string, unknown]>([
    ['one element', createElement('i')],
    // The headers of the library's list, the only such elements on a shortcut's page.
    ['several children', [false, 'text', createElement('i')]],
  ])("takes Steam's React from a focusable component with %s", (_case, children) => {
    const Focusable = () => null;
    const document = documentWith(
      {},
      { type: Focusable, memoizedProps: { onActivate: vi.fn(), children } }
    );
    const react = focusableReact(document, new Part());
    expect(react).toMatchObject({ Focusable, Component: Base });
    expect(react?.element('b', { children: 'x' })).toMatchObject({
      $$typeof: Reflect.get(createElement('b'), '$$typeof'),
      type: 'b',
    });
  });
});
