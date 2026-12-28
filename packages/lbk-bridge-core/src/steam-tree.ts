import { G } from '@mobily/ts-belt';
import { type Fiber, fibersAbove, findInFibers } from './achievement-page-fiber';
import { isLbkShortcut } from './lbk-shortcut';
import { type ComponentInstance, isInstance } from './props-patch';
import { isLibraryApp } from './steam-globals';
import { reactFrom, type SteamReact, steamReact } from './steam-react';

type Page = Pick<Document, 'querySelectorAll'>;

// Enough for the root of Steam's tree from any element in it.
const MAX_DEPTH = 5000;
const FOCUSABLE = '[role]';

function liveRoot(page: Page): unknown {
  for (const el of page.querySelectorAll(FOCUSABLE)) {
    const top = fibersAbove(el, MAX_DEPTH).at(-1);
    if (top) {
      // An element may still hold the fiber of the previous commit; the root knows the current one.
      return (G.isObject(top.stateNode) && top.stateNode.current) || top;
    }
  }
  return undefined;
}

function fibersIn(page: Page, matches: (fiber: Fiber) => boolean): Fiber[] {
  const found: Fiber[] = [];
  findInFibers(liveRoot(page), (fiber) => {
    if (matches(fiber)) {
      found.push(fiber);
    }
    return undefined;
  });
  return found;
}

// By their props, also those that drew nothing and so have no element to start from.
export const mountedIn = (
  page: Page,
  matches: (props: unknown) => boolean
): ComponentInstance[] =>
  fibersIn(page, ({ memoizedProps }) => matches(memoizedProps)).flatMap(
    ({ stateNode }) => (isInstance(stateNode) ? [stateNode] : [])
  );

export function focusableReact(
  page: Page,
  instance: ComponentInstance
): SteamReact | undefined {
  for (const el of page.querySelectorAll(FOCUSABLE)) {
    const react = steamReact(instance, el);
    if (react) {
      return react;
    }
  }
  // Games in the library's list are all there is without its headers; Steam passes this prop, though unset, to no other component.
  const [game] = fibersIn(
    page,
    ({ type, memoizedProps: props }) =>
      !G.isString(type) && G.isObject(props) && 'onButtonDown' in props
  );
  return game && reactFrom(instance, game);
}

const isElement = (node: unknown): node is HTMLElement =>
  G.isObject(node) && G.isFunction(node.before);

const elementBelow = (fiber: Fiber): HTMLElement | undefined => {
  if (isElement(fiber.stateNode)) {
    return fiber.stateNode;
  }
  return G.isObject(fiber.child) ? elementBelow(fiber.child) : undefined;
};

// «Some information is unavailable»: the one component of the page given an overview and nothing else.
export function findNotice(page: Page): HTMLElement | undefined {
  const [notice] = fibersIn(
    page,
    ({ memoizedProps: props, stateNode }) =>
      isInstance(stateNode) &&
      G.isObject(props) &&
      Object.keys(props).join() === 'overview' &&
      isLibraryApp(props.overview) &&
      isLbkShortcut(props.overview)
  );
  return notice && elementBelow(notice);
}
