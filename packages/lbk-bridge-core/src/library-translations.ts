import { F } from '@mobily/ts-belt';
import pWaitFor from 'p-wait-for';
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
import type { PropsPatch } from './props-patch';
import type { SteamGlobals } from './steam-globals';
import { steamReact } from './steam-react';

const LOOK_INTERVAL_MS = 1000;
const LINK = '[role="link"]';
const GAME_PAGE = /^\/library\/app\/\d+/;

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
  const patches = new Set<PropsPatch>();
  const refresh = (): void => {
    for (const patch of patches) {
      patch.refresh();
    }
  };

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

  const findOnGamePage = <T>(find: (document: Document) => T | undefined) => {
    for (const window of steam.SteamUIStore?.WindowStore?.SteamUIWindows ?? []) {
      const document = window.BrowserWindow?.document;
      if (document && GAME_PAGE.test(window.History?.location?.pathname ?? '')) {
        const found = find(document);
        if (found) {
          return found;
        }
      }
    }
    return undefined;
  };

  // A component's class is reachable only through a mounted one; once extended it serves every later page.
  const extendOnce = async (
    extend: (document: Document) => PropsPatch | 'taken' | undefined
  ): Promise<void> => {
    // No signal option: p-wait-for leaves a listener on it after every pause, and this wait may never end.
    const patch = await pWaitFor(
      () => {
        if (signal.aborted) {
          return pWaitFor.resolveWith(null);
        }
        try {
          const done = findOnGamePage(extend);
          return done !== undefined && pWaitFor.resolveWith(done);
        } catch (e) {
          warnOnce(e);
          return false;
        }
      },
      { interval: LOOK_INTERVAL_MS }
    );
    if (!patch) {
      return;
    }
    if (patch === 'taken') {
      console.warn('[LBK] Another plugin has already changed this part of the page');
      return;
    }
    patches.add(patch);
    if (!state.data) {
      await load();
    }
  };

  const extendDesktop = (document: Document): PropsPatch | 'taken' | undefined => {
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

  const extendBigPicture = (document: Document): PropsPatch | 'taken' | undefined => {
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
      for (const patch of patches) {
        patch.dispose();
      }
      patches.clear();
    },
  };
}
