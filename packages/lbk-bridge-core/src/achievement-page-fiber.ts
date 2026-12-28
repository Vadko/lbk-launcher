import { G } from '@mobily/ts-belt';
import { isQueryClient, type QueryClient } from './achievement-query-cache';

// The community page holds about 2000 fibers; the cap bounds a walk over a foreign tree.
const WALK_LIMIT = 20_000;
const CONTAINER_KEY = '__reactContainer$';
const FIBER_KEY = '__reactFiber$';

export type Fiber = Record<string, unknown>;

// Breadth-first over child and sibling links until read() finds something.
export function findInFibers<T>(
  root: unknown,
  read: (fiber: Fiber) => T | undefined
): T | undefined {
  const queue: unknown[] = [root];
  for (const [i, fiber] of queue.entries()) {
    if (i >= WALK_LIMIT) {
      return undefined;
    }
    if (G.isObject(fiber)) {
      const found = read(fiber);
      if (found !== undefined) {
        return found;
      }
      queue.push(fiber.child, fiber.sibling);
    }
  }
  return undefined;
}

export function findQueryClient(root: unknown): QueryClient | undefined {
  return findInFibers(root, ({ memoizedProps: props }) =>
    G.isObject(props) && isQueryClient(props.client) ? props.client : undefined
  );
}

// Server HTML React has not hydrated yet: the root itself, or a Suspense or Activity boundary below it.
export function hasDehydratedFibers(root: unknown): boolean {
  const found = findInFibers(root, ({ memoizedState: state }) =>
    G.isObject(state) &&
    (state.isDehydrated === true || G.isNotNullable(state.dehydrated))
      ? true
      : undefined
  );
  return found === true;
}

// The current HostRoot fiber of what createRoot/hydrateRoot returned.
export function reactRootFiber(root: unknown): unknown {
  return G.isObject(root) && G.isObject(root._internalRoot)
    ? root._internalRoot.current
    : undefined;
}

const ownProperty = (el: object, prefix: string): unknown => {
  const key = Object.keys(el).find((k) => k.startsWith(prefix));
  return key === undefined ? undefined : Reflect.get(el, key);
};

const elementFiber = (el: object): unknown => ownProperty(el, FIBER_KEY);

// The element's own fiber first, then its parents up to the limit.
export function fibersAbove(el: object, limit: number): Fiber[] {
  const own = elementFiber(el);
  const chain = G.isObject(own) ? [own] : [];
  for (const { return: parent } of chain) {
    if (chain.length < limit && G.isObject(parent)) {
      chain.push(parent);
    }
  }
  return chain;
}

// A container keeps the HostRoot fiber React made first; after a commit the live one is its FiberRoot's current.
export function containerRootFiber(el: object): unknown {
  const fiber = ownProperty(el, CONTAINER_KEY);
  return G.isObject(fiber) &&
    G.isObject(fiber.stateNode) &&
    G.isObject(fiber.stateNode.current)
    ? fiber.stateNode.current
    : fiber;
}

// The nearest provider above a node React rendered; a portal's parent chain leads through the tree that rendered it.
export function queryClientAbove(el: object): QueryClient | undefined {
  for (const { memoizedProps: props } of fibersAbove(el, WALK_LIMIT)) {
    if (G.isObject(props) && isQueryClient(props.client)) {
      return props.client;
    }
  }
  return undefined;
}
