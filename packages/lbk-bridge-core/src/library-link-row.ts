import { G } from '@mobily/ts-belt';
import { elementFiber } from './achievement-page-fiber';
import {
  type ComponentInstance,
  isInstance,
  type PropsPatch,
  patchProps,
} from './props-patch';

const MAX_DEPTH = 6;

export interface SteamLink {
  label: unknown;
  url: string;
}

interface RowProps {
  links: readonly unknown[];
  overview: { appid: number };
}

export interface LinkRow {
  instance: ComponentInstance;
  region: Element;
}

const isRowProps = (props: unknown): props is RowProps =>
  G.isObject(props) &&
  G.isArray(props.links) &&
  G.isObject(props.overview) &&
  G.isNumber(props.overview.appid);

// By its props, since Steam's class names and component names change with every build.
export function findLinkRow(
  document: Pick<Document, 'querySelectorAll'>
): LinkRow | undefined {
  for (const region of document.querySelectorAll('[role="region"]')) {
    let fiber = elementFiber(region);
    for (let depth = 0; G.isObject(fiber) && depth < MAX_DEPTH; depth += 1) {
      if (isRowProps(fiber.memoizedProps) && isInstance(fiber.stateNode)) {
        return { instance: fiber.stateNode, region };
      }
      fiber = fiber.return;
    }
  }
  return undefined;
}

export function extendLinkRow(
  { instance }: Pick<LinkRow, 'instance'>,
  linkFor: (appid: number) => SteamLink | undefined
): PropsPatch | undefined {
  return patchProps([instance], (props) => {
    const link = isRowProps(props) ? linkFor(props.overview.appid) : undefined;
    return isRowProps(props) && link
      ? { ...props, links: [...props.links, link] }
      : undefined;
  });
}
