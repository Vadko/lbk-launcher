import { G } from '@mobily/ts-belt';
import { elementFiber } from './achievement-page-fiber';

const MAX_DEPTH = 6;

export interface SteamLink {
  label: unknown;
  url: string;
}

interface RowProps {
  links: readonly unknown[];
  overview: { appid: number };
}

interface RowInstance {
  props: unknown;
  forceUpdate(): void;
}

export interface LinkRow {
  instance: RowInstance;
  region: Element;
}

export interface LinkRowPatch {
  refresh(): void;
  dispose(): void;
}

const isRowProps = (props: unknown): props is RowProps =>
  G.isObject(props) &&
  G.isArray(props.links) &&
  G.isObject(props.overview) &&
  G.isNumber(props.overview.appid);

const isRowInstance = (node: unknown): node is RowInstance =>
  G.isObject(node) && G.isFunction(node.forceUpdate);

// By its props, since Steam's class names and component names change with every build.
export function findLinkRow(
  document: Pick<Document, 'querySelectorAll'>
): LinkRow | undefined {
  for (const region of document.querySelectorAll('[role="region"]')) {
    let fiber = elementFiber(region);
    for (let depth = 0; G.isObject(fiber) && depth < MAX_DEPTH; depth += 1) {
      if (isRowProps(fiber.memoizedProps) && isRowInstance(fiber.stateNode)) {
        return { instance: fiber.stateNode, region };
      }
      fiber = fiber.return;
    }
  }
  return undefined;
}

// mobx-react makes render read-only on each instance, so the link goes in through props, which React assigns.
export function extendLinkRow(
  { instance: mounted }: Pick<LinkRow, 'instance'>,
  linkFor: (appid: number) => SteamLink | undefined
): LinkRowPatch | undefined {
  const proto: object = Object.getPrototypeOf(mounted);
  if (Object.hasOwn(proto, 'props')) {
    return undefined;
  }
  const steamProps = new WeakMap<object, unknown>();
  const rows = new Set<WeakRef<RowInstance>>();
  let extended = new WeakMap<object, RowProps>();

  const linkOrNothing = (appid: number): SteamLink | undefined => {
    try {
      return linkFor(appid);
    } catch (e) {
      console.warn('[LBK] library link', e);
      return undefined;
    }
  };
  const extend = (props: unknown): unknown => {
    if (!isRowProps(props)) {
      return props;
    }
    const known = extended.get(props);
    if (known) {
      return known;
    }
    const link = linkOrNothing(props.overview.appid);
    if (!link) {
      return props;
    }
    const next = { ...props, links: [...props.links, link] };
    extended.set(props, next);
    return next;
  };
  const eachRow = (visit: (row: RowInstance) => void): void => {
    for (const ref of rows) {
      const row = ref.deref();
      if (row) {
        visit(row);
      } else {
        rows.delete(ref);
      }
    }
  };

  Object.defineProperty(proto, 'props', {
    configurable: true,
    get(this: RowInstance) {
      return extend(steamProps.get(this));
    },
    set(this: RowInstance, value: unknown) {
      if (!steamProps.has(this)) {
        rows.add(new WeakRef(this));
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
      eachRow((row) => row.forceUpdate());
    },
    dispose() {
      Reflect.deleteProperty(proto, 'props');
      eachRow((row) => {
        row.props = steamProps.get(row);
        row.forceUpdate();
      });
    },
  };
}
