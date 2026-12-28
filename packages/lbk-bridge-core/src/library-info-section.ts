import { G } from '@mobily/ts-belt';
import { fibersAbove } from './achievement-page-fiber';
import {
  type ComponentInstance,
  isInstance,
  type PropsPatch,
  patchProps,
} from './props-patch';
import { isLibraryApp, type LibraryApp } from './steam-globals';

const MAX_DEPTH = 100;
// Only Big Picture has a section of this name: its «Game info» tab.
const INFO = 'info';

interface SectionProps {
  name: string;
  parent: object;
  children: unknown;
}

interface SectionLink {
  instance: ComponentInstance;
  link: Element;
}

export const isSectionProps = (props: unknown): props is SectionProps =>
  G.isObject(props) &&
  G.isString(props.name) &&
  G.isObject(props.parent) &&
  G.isFunction(props.parent.RegisterSection);

function sectionAbove(link: Element): ComponentInstance | undefined {
  for (const { memoizedProps, stateNode } of fibersAbove(link, MAX_DEPTH)) {
    if (isSectionProps(memoizedProps) && isInstance(stateNode)) {
      return stateNode;
    }
  }
  return undefined;
}

// Every section of a game page is one class, so any of them leads to the info tab's.
export function sectionsWithLinks(
  document: Pick<Document, 'querySelectorAll'>
): SectionLink[] {
  return Array.from(document.querySelectorAll('[role="link"]')).flatMap((link) => {
    const instance = sectionAbove(link);
    return instance ? [{ instance, link }] : [];
  });
}

function appOf(content: unknown): LibraryApp | undefined {
  const props = G.isObject(content) ? content.props : undefined;
  const overview = G.isObject(props) ? props.overview : undefined;
  return isLibraryApp(overview) ? overview : undefined;
}

export function extendSection(
  mounted: readonly [ComponentInstance, ...ComponentInstance[]],
  name: string,
  blockFor: (app: LibraryApp) => object | undefined
): PropsPatch | undefined {
  return patchProps(mounted, (props) => {
    if (!isSectionProps(props) || props.name !== name) {
      return undefined;
    }
    const app = appOf(props.children);
    const block = app && blockFor(app);
    return block && { ...props, children: [block, props.children] };
  });
}

export const extendInfoSection = (
  mounted: Parameters<typeof extendSection>[0],
  blockFor: (appid: number) => object | undefined
): PropsPatch | undefined => extendSection(mounted, INFO, ({ appid }) => blockFor(appid));
