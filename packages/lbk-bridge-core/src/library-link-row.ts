import { G } from '@mobily/ts-belt';
import { fibersAbove } from './achievement-page-fiber';
import {
  type ComponentInstance,
  isInstance,
  type PropsPatch,
  patchProps,
} from './props-patch';
import { isLibraryApp, type LibraryApp } from './steam-globals';

const MAX_DEPTH = 6;

export interface SteamLink {
  label: unknown;
  url: string;
}

interface RowProps {
  links: readonly unknown[];
  overview: LibraryApp;
}

export interface LinkRow {
  instance: ComponentInstance;
  region: Element;
}

export const isRowProps = (props: unknown): props is RowProps =>
  G.isObject(props) && G.isArray(props.links) && isLibraryApp(props.overview);

// By its props, since Steam's class names and component names change with every build.
export function findLinkRow(
  document: Pick<Document, 'querySelectorAll'>
): LinkRow | undefined {
  for (const region of document.querySelectorAll('[role="region"]')) {
    for (const { memoizedProps, stateNode } of fibersAbove(region, MAX_DEPTH)) {
      if (isRowProps(memoizedProps) && isInstance(stateNode)) {
        return { instance: stateNode, region };
      }
    }
  }
  return undefined;
}

export function extendLinks(
  instance: ComponentInstance,
  linksFor: (app: LibraryApp) => readonly SteamLink[] | undefined
): PropsPatch | undefined {
  return patchProps([instance], (props) => {
    const links = isRowProps(props) ? linksFor(props.overview) : undefined;
    return isRowProps(props) && links
      ? { ...props, links: [...props.links, ...links] }
      : undefined;
  });
}

export function extendLinkRow(
  { instance }: Pick<LinkRow, 'instance'>,
  linkFor: (appid: number) => SteamLink | undefined
): PropsPatch | undefined {
  return extendLinks(instance, ({ appid }) => {
    const link = linkFor(appid);
    return link && [link];
  });
}
