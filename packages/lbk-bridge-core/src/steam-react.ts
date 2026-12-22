import { G } from '@mobily/ts-belt';
import { elementFiber } from './achievement-page-fiber';
import type { LinkRow } from './library-link-row';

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

// Steam exposes no React; its own link has everything needed to make elements of the same version.
export function steamReact({ instance, region }: LinkRow): SteamReact | undefined {
  const Component: unknown = Object.getPrototypeOf(instance.constructor);
  const link = region.querySelector('[role="link"]');
  let fiber = link ? elementFiber(link) : undefined;
  for (let depth = 0; G.isObject(fiber) && depth < MAX_DEPTH; depth += 1) {
    const props = fiber.memoizedProps;
    if (G.isObject(props) && G.isFunction(props.onActivate)) {
      const sample = props.children;
      if (!G.isObject(sample) || !('$$typeof' in sample) || !isBaseClass(Component)) {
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
    fiber = fiber.return;
  }
  return undefined;
}
