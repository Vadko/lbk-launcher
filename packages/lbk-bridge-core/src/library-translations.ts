import { F } from '@mobily/ts-belt';
import type { OpHandlers, PluginOnlySteamOps } from './contract';
import { extendInfoSection, sectionsWithLinks } from './library-info-section';
import { extendLinkRow, findLinkRow } from './library-link-row';
import type { LibrarySettings } from './library-settings';
import {
  type LibraryTranslations,
  parseLibraryTranslations,
} from './library-translations-data';
import type { LibraryLabels } from './library-translations-file';
import { createTranslationsView, type ViewProps } from './library-translations-view';
import { createOpener, type OpenerDeps, sitePageUrl } from './open-in-lbk';
import { createPageExtensions, type ExtendPage } from './page-extensions';
import type { SteamGlobals } from './steam-globals';
import { steamReact } from './steam-react';

const LINK = '[role="link"]';

interface LibraryTranslationsDeps {
  steam: SteamGlobals;
  readJson(name: string): Promise<unknown>;
  signal: AbortSignal;
  requests: OpenerDeps['requests'];
  shortcut: OpenerDeps['shortcut'];
  settings: LibrarySettings;
}

// Shows LBK's translations on the library's game page, from translations.json.
export function createLibraryTranslations(deps: LibraryTranslationsDeps) {
  const { steam, readJson, signal, requests, shortcut, settings } = deps;
  const state: { data: LibraryTranslations | null } = { data: null };
  const extensions = createPageExtensions(steam, signal);
  const { refresh } = extensions;

  const open = createOpener({
    requests,
    shortcut,
    openBrowser: (url) => steam.SteamClient?.System?.OpenInSystemBrowser?.(url),
  });

  const load = async (): Promise<void> => {
    const next = parseLibraryTranslations(await readJson('translations.json'));
    if (!signal.aborted) {
      state.data = next;
      refresh();
    }
  };

  const unsubscribe = settings.subscribe(refresh);

  const warnOnce = F.once((reason: unknown) =>
    console.warn('[LBK] Steam link row is not ready', reason)
  );

  const viewProps = (appid: number): ViewProps | undefined => {
    const { data } = state;
    const entries = settings.shown() ? data?.apps.get(appid) : undefined;
    return data && entries
      ? {
          appid,
          entries,
          labels: data.labels,
          listOpen: settings.listOpen(),
          toggleList: settings.toggleList,
          open: (entry) => void open(entry),
        }
      : undefined;
  };

  const extendOnce = async (extend: ExtendPage): Promise<void> => {
    if ((await extensions.add(extend, warnOnce)) && !state.data) {
      await load();
    }
  };

  const extendDesktop: ExtendPage = (document) => {
    const row = findLinkRow(document);
    const react = row && steamReact(row.instance, row.region.querySelector(LINK));
    if (!react) {
      if (row) {
        warnOnce('no usable link');
      }
      return undefined;
    }
    const view = createTranslationsView(react);
    const patch = extendLinkRow(row, (appid) => {
      const props = viewProps(appid);
      return props && { label: view.link(props), url: sitePageUrl(props.entries[0]) };
    });
    return patch ?? 'taken';
  };

  const extendBigPicture: ExtendPage = (document) => {
    const sections = sectionsWithLinks(document);
    for (const { instance, link } of sections) {
      const react = steamReact(instance, link);
      if (react) {
        const view = createTranslationsView(react);
        const mounted = sections.map((section) => section.instance);
        const patch = extendInfoSection([instance, ...mounted], (appid) => {
          const props = viewProps(appid);
          return props && view.section(props);
        });
        return patch ?? 'taken';
      }
    }
    return undefined;
  };

  const ops: OpHandlers<Pick<PluginOnlySteamOps, 'translationsReload'>> = {
    translationsReload: async () => {
      await load();
      return { apps: state.data?.apps.size ?? 0 };
    },
  };

  return {
    ops,
    // For the hosts' settings pages, which may open before any game page.
    async labels(): Promise<LibraryLabels | undefined> {
      if (!state.data) {
        await load().catch((e: unknown) => console.warn('[LBK] library labels', e));
      }
      return state.data?.labels;
    },
    start(): void {
      for (const extend of [extendDesktop, extendBigPicture]) {
        extendOnce(extend).catch((e: unknown) => {
          if (!signal.aborted) {
            console.warn('[LBK] library translations', e);
          }
        });
      }
    },
    dispose(): void {
      unsubscribe();
      extensions.dispose();
    },
  };
}
