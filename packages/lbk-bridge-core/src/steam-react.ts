import { G } from '@mobily/ts-belt';
import { fibersAbove } from './achievement-page-fiber';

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

// Steam exposes no React; its own link has everything needed to make elements of the same version.
export function steamReact(
  instance: object,
  link: Element | null
): SteamReact | undefined {
  const Component: unknown = Object.getPrototypeOf(instance.constructor);
  for (const fiber of link ? fibersAbove(link, MAX_DEPTH) : []) {
    const props = fiber.memoizedProps;
    if (G.isObject(props) && G.isFunction(props.onActivate)) {
      const sample = [props.children].flat().find(isElement);
      if (!sample || !isBaseClass(Component)) {
        return undefined;
      }
      return {
        Component,
        Focusable: fiber.type,
        element: (type, elementProps, key) => ({
          ...sample,
          type,
          key: key ?? null,
          ref: elementProps.ref ?? null,
          props: elementProps,
          _store: {},
        }),
      };
    }
  }
  return undefined;
}
