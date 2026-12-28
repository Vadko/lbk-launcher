import { G } from '@mobily/ts-belt';

export interface ComponentInstance {
  props: unknown;
  forceUpdate(): void;
}

export interface PropsPatch {
  refresh(): void;
  dispose(): void;
}

export const isInstance = (node: unknown): node is ComponentInstance =>
  G.isObject(node) && G.isFunction(node.forceUpdate);

// Returns undefined to leave the props as they are.
type Extend = (props: unknown) => object | undefined;
type Mounted = readonly [ComponentInstance, ...ComponentInstance[]];

interface ClassPatch {
  add(mounted: Mounted, extend: Extend): PropsPatch;
}

// By the accessor's getter, so an accessor someone else put there is never taken for ours.
const ownPatches = new WeakMap<object, ClassPatch>();

function patchClass(proto: object): ClassPatch {
  const steamProps = new WeakMap<object, unknown>();
  const instances = new Set<WeakRef<ComponentInstance>>();
  const extenders = new Set<Extend>();
  const cache = { extended: new WeakMap<object, unknown>() };

  const extendedBy = (props: unknown, extend: Extend): unknown => {
    try {
      return extend(props) ?? props;
    } catch (e) {
      console.warn('[LBK] library page', e);
      return props;
    }
  };
  // One object per props, or Steam would see a change on every read.
  const extendOnce = (props: unknown): unknown => {
    if (!G.isObject(props)) {
      return props;
    }
    if (!cache.extended.has(props)) {
      cache.extended.set(props, [...extenders].reduce(extendedBy, props));
    }
    return cache.extended.get(props);
  };
  const eachInstance = (visit: (instance: ComponentInstance) => void): void => {
    for (const ref of instances) {
      const instance = ref.deref();
      if (instance) {
        visit(instance);
      } else {
        instances.delete(ref);
      }
    }
  };
  const refresh = (): void => {
    cache.extended = new WeakMap();
    eachInstance((instance) => instance.forceUpdate());
  };

  function getter(this: ComponentInstance): unknown {
    return extendOnce(steamProps.get(this));
  }
  Object.defineProperty(proto, 'props', {
    configurable: true,
    get: getter,
    set(this: ComponentInstance, value: unknown) {
      if (!steamProps.has(this)) {
        instances.add(new WeakRef(this));
      }
      steamProps.set(this, value);
    },
  });

  const patch: ClassPatch = {
    add(mounted, extend) {
      extenders.add(extend);
      for (const instance of mounted) {
        // Without own props it is adopted already, and reading them would store ours as Steam's.
        if (
          Object.getPrototypeOf(instance) === proto &&
          Object.hasOwn(instance, 'props')
        ) {
          const { props } = instance;
          Reflect.deleteProperty(instance, 'props');
          instance.props = props;
        }
      }
      refresh();
      return {
        refresh,
        dispose() {
          if (!extenders.delete(extend)) {
            return;
          }
          if (extenders.size > 0) {
            refresh();
            return;
          }
          Reflect.deleteProperty(proto, 'props');
          eachInstance((instance) => {
            instance.props = steamProps.get(instance);
            instance.forceUpdate();
          });
        },
      };
    },
  };
  ownPatches.set(getter, patch);
  return patch;
}

// mobx-react makes render read-only on each instance, so changes go in through props, which React assigns.
export function patchProps(
  // Of one class; React gives a later one its props through the patched prototype by itself.
  mounted: Mounted,
  extend: Extend
): PropsPatch | undefined {
  const proto: object = Object.getPrototypeOf(mounted[0]);
  if (!Object.hasOwn(proto, 'props')) {
    return patchClass(proto).add(mounted, extend);
  }
  const getter = Object.getOwnPropertyDescriptor(proto, 'props')?.get;
  return getter && ownPatches.get(getter)?.add(mounted, extend);
}
