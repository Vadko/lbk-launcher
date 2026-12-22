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

// mobx-react makes render read-only on each instance, so changes go in through props, which React assigns.
export function patchProps(
  mounted: ComponentInstance,
  // Returns undefined to leave the props as Steam made them.
  extend: (props: unknown) => object | undefined
): PropsPatch | undefined {
  const proto: object = Object.getPrototypeOf(mounted);
  if (Object.hasOwn(proto, 'props')) {
    return undefined;
  }
  const steamProps = new WeakMap<object, unknown>();
  const instances = new Set<WeakRef<ComponentInstance>>();
  let extended = new WeakMap<object, object>();

  const extendOnce = (props: unknown): unknown => {
    if (!G.isObject(props)) {
      return props;
    }
    const known = extended.get(props);
    if (known) {
      return known;
    }
    try {
      const next = extend(props);
      if (next) {
        extended.set(props, next);
        return next;
      }
    } catch (e) {
      console.warn('[LBK] library page', e);
    }
    return props;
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

  Object.defineProperty(proto, 'props', {
    configurable: true,
    get(this: ComponentInstance) {
      return extendOnce(steamProps.get(this));
    },
    set(this: ComponentInstance, value: unknown) {
      if (!steamProps.has(this)) {
        instances.add(new WeakRef(this));
      }
      steamProps.set(this, value);
    },
  });

  const { props } = mounted;
  Reflect.deleteProperty(mounted, 'props');
  mounted.props = props;
  mounted.forceUpdate();

  return {
    refresh() {
      extended = new WeakMap();
      eachInstance((instance) => instance.forceUpdate());
    },
    dispose() {
      Reflect.deleteProperty(proto, 'props');
      eachInstance((instance) => {
        instance.props = steamProps.get(instance);
        instance.forceUpdate();
      });
    },
  };
}
