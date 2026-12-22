import { G } from '@mobily/ts-belt';
import { elementFiber } from './achievement-page-fiber';
import {
  type ComponentInstance,
  isInstance,
  type PropsPatch,
  patchProps,
} from './props-patch';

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

const isSectionProps = (props: unknown): props is SectionProps =>
  G.isObject(props) &&
  G.isString(props.name) &&
  G.isObject(props.parent) &&
  G.isFunction(props.parent.RegisterSection);

function sectionAbove(link: Element): ComponentInstance | undefined {
  let fiber = elementFiber(link);
  for (let depth = 0; G.isObject(fiber) && depth < MAX_DEPTH; depth += 1) {
    if (isSectionProps(fiber.memoizedProps) && isInstance(fiber.stateNode)) {
      return fiber.stateNode;
    }
    fiber = fiber.return;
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

function appidOf(content: unknown): number | undefined {
  const props = G.isObject(content) ? content.props : undefined;
  const overview = G.isObject(props) ? props.overview : undefined;
  return G.isObject(overview) && G.isNumber(overview.appid) ? overview.appid : undefined;
}

export function extendInfoSection(
  mounted: readonly [ComponentInstance, ...ComponentInstance[]],
  blockFor: (appid: number) => object | undefined
): PropsPatch | undefined {
  return patchProps(mounted, (props) => {
    if (!isSectionProps(props) || props.name !== INFO) {
      return undefined;
    }
    const appid = appidOf(props.children);
    const block = appid === undefined ? undefined : blockFor(appid);
    return block && { ...props, children: [block, props.children] };
  });
}
