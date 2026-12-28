import { F } from '@mobily/ts-belt';
import type { OpHandlers, PluginOnlySteamOps } from './contract';
import { type LbkPage, parseLbkPage } from './lbk-page-data';
import type { LbkPageLabels } from './lbk-page-file';
import { createLbkPageView, type PageProps } from './lbk-page-view';
import { isLbkShortcut } from './lbk-shortcut';
import { extendSection, isSectionProps } from './library-info-section';
import { extendLinks, isRowProps } from './library-link-row';
import type { LibrarySettings } from './library-settings';
import { createPageExtensions, type ExtendPage } from './page-extensions';
import type { LibraryApp, SteamGlobals } from './steam-globals';
import { findNotice, focusableReact, mountedIn } from './steam-tree';

// Steam itself picks the place: the system browser on the desktop, its own page in Big Picture.
const external = (url: string): string => `steam://openurl_external/${url}`;

// Only Big Picture has a section of this name on a shortcut's page, and leaves it empty.
const ACTIVITY = 'activity';
const NOTHING_FOCUSABLE = 'no usable focusable component on the page';

interface LbkPageDeps {
  steam: SteamGlobals;
  readJson(name: string): Promise<unknown>;
  signal: AbortSignal;
  settings: LibrarySettings;
}

// Fills the library page of LBK's own shortcut, from lbk-page.json.
export function createLbkPage({ steam, readJson, signal, settings }: LbkPageDeps) {
  const state: { page: LbkPage | null } = { page: null };
  const extensions = createPageExtensions(steam, signal);
  const warnOnce = F.once((e: unknown) => console.warn('[LBK] LBK page', e));

  const load = async (): Promise<void> => {
    const next = parseLbkPage(await readJson('lbk-page.json'));
    if (!signal.aborted) {
      state.page = next;
      extensions.refresh();
    }
  };
  const unsubscribe = settings.subscribe(extensions.refresh);

  const open = (url: string): void =>
    steam.SteamClient?.URL?.ExecuteSteamURL?.(external(url));
  const propsFor = (app: LibraryApp): PageProps | undefined => {
    const { page } = state;
    return page && page.links.length > 0 && settings.lbkPage() && isLbkShortcut(app)
      ? { page, open }
      : undefined;
  };

  const extendDesktop: ExtendPage = (document) => {
    const [row] = mountedIn(document, isRowProps);
    const react = row && focusableReact(document, row);
    if (!react) {
      if (row) {
        warnOnce(NOTHING_FOCUSABLE);
      }
      return undefined;
    }
    const view = createLbkPageView(react, findNotice);
    const patch = extendLinks(row, (app) => {
      const props = propsFor(app);
      return props?.page.links.map(({ label, url }, i) => ({
        label: i === 0 ? view.label(props) : label,
        url: external(url),
      }));
    });
    return patch ?? 'taken';
  };

  const extendBigPicture: ExtendPage = (document) => {
    const [first, ...others] = mountedIn(document, isSectionProps);
    const react = first && focusableReact(document, first);
    if (!react) {
      if (first) {
        warnOnce(NOTHING_FOCUSABLE);
      }
      return undefined;
    }
    const view = createLbkPageView(react, findNotice);
    const patch = extendSection([first, ...others], ACTIVITY, (app) => {
      const props = propsFor(app);
      return props && view.section(props);
    });
    return patch ?? 'taken';
  };

  const ops: OpHandlers<Pick<PluginOnlySteamOps, 'lbkPageReload'>> = {
    lbkPageReload: async () => {
      await load();
      return { news: state.page?.news.length ?? 0 };
    },
  };

  return {
    ops,
    // For the hosts' settings pages, which may open before any game page.
    async labels(): Promise<LbkPageLabels | undefined> {
      if (!state.page) {
        await load().catch((e: unknown) => console.warn('[LBK] page labels', e));
      }
      return state.page?.labels;
    },
    start(): void {
      for (const extend of [extendDesktop, extendBigPicture]) {
        extensions
          .add(extend, warnOnce)
          .then((added) => (added && !state.page ? load() : undefined))
          .catch(warnOnce);
      }
    },
    dispose(): void {
      unsubscribe();
      extensions.dispose();
    },
  };
}
