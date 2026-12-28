import { G } from '@mobily/ts-belt';
import { type Fiber, fibersAbove } from './achievement-page-fiber';

const MAX_DEPTH = 8;

interface ReactComponent<P, S> {
  props: P;
  state: S;
  setState(state: Partial<S>): void;
}

export interface SteamReact {
  Component: new <P, S>(props: P) => ReactComponent<P, S>;
  // Steam's own component behind its links, known to its focus navigation.
  Focusable: unknown;
  element(type: unknown, props: Record<string, unknown>, key?: string): object;
}

const isBaseClass = (value: unknown): value is SteamReact['Component'] =>
  G.isFunction(value);

const isElement = (node: unknown): node is object =>
  G.isObject(node) && '$$typeof' in node;

// Steam exposes no React; its own focusable component has everything needed to make elements of the same version.
export function reactFrom(instance: object, focusable: Fiber): SteamReact | undefined {
  const Component: unknown = Object.getPrototypeOf(instance.constructor);
  const props = focusable.memoizedProps;
  const sample = G.isObject(props) && [props.children].flat().find(isElement);
  return sample && isBaseClass(Component)
    ? {
        Component,
        Focusable: focusable.type,
        element: (type, elementProps, key) => ({
          ...sample,
          type,
          key: key ?? null,
          ref: elementProps.ref ?? null,
          props: elementProps,
          _store: {},
        }),
      }
    : undefined;
}

export function steamReact(
  instance: object,
  link: Element | null
): SteamReact | undefined {
  const focusable = (link ? fibersAbove(link, MAX_DEPTH) : []).find(
    ({ memoizedProps: props }) => G.isObject(props) && G.isFunction(props.onActivate)
  );
  return focusable && reactFrom(instance, focusable);
}
