import { F } from '@mobily/ts-belt';
import pWaitFor from 'p-wait-for';
import type { OpHandlers, PluginOnlySteamOps } from './contract';
import {
  extendLinkRow,
  findLinkRow,
  type LinkRow,
  type LinkRowPatch,
  type SteamLink,
} from './library-link-row';
import {
  type LibraryTranslations,
  parseLibraryTranslations,
} from './library-translations-data';
import { createTranslationsView } from './library-translations-view';
import { createOpener, sitePageUrl } from './open-in-lbk';
import type { SteamGlobals } from './steam-globals';
import { type SteamReact, steamReact } from './steam-react';

const LOOK_INTERVAL_MS = 1000;
const GAME_PAGE = /^\/library\/app\/\d+/;

interface LibraryTranslationsDeps {
  steam: SteamGlobals;
  readJson(name: string): Promise<unknown>;
  signal: AbortSignal;
  ask(gameId: string): Promise<boolean>;
}

// Shows LBK's translations on the library's game page, from translations.json.
export function createLibraryTranslations(deps: LibraryTranslationsDeps) {
  const { steam, readJson, signal, ask } = deps;
  let data: LibraryTranslations | null = null;
  let patch: LinkRowPatch | undefined;

  const open = createOpener({
    ask,
    openBrowser: (url) => steam.SteamClient?.System?.OpenInSystemBrowser?.(url),
  });

  const load = async (): Promise<void> => {
    const next = parseLibraryTranslations(await readJson('translations.json'));
    if (!signal.aborted) {
      data = next;
      patch?.refresh();
    }
  };

  const warnOnce = F.once((reason: unknown) =>
    console.warn('[LBK] Steam link row is not ready', reason)
  );

  const findRow = (): { row: LinkRow; react: SteamReact } | undefined => {
    for (const window of steam.SteamUIStore?.WindowStore?.SteamUIWindows ?? []) {
      const document = window.BrowserWindow?.document;
      if (document && GAME_PAGE.test(window.History?.location?.pathname ?? '')) {
        const row = findLinkRow(document);
        const react = row && steamReact(row);
        if (react) {
          return { row, react };
        }
        if (row) {
          warnOnce('no usable link');
        }
      }
    }
    return undefined;
  };

  // The component's class is reachable only through a mounted row; once extended it serves every later page.
  const run = async (): Promise<void> => {
    const { row, react } = await pWaitFor(
      () => {
        try {
          const found = findRow();
          return found !== undefined && pWaitFor.resolveWith(found);
        } catch (e) {
          warnOnce(e);
          return false;
        }
      },
      { interval: LOOK_INTERVAL_MS, signal }
    );
    const view = createTranslationsView(react);
    const linkFor = (appid: number): SteamLink | undefined => {
      const entries = data?.apps.get(appid);
      return data && entries
        ? {
            label: view.link({
              appid,
              entries,
              labels: data.labels,
              open: (entry) => void open(entry),
            }),
            url: sitePageUrl(entries[0]),
          }
        : undefined;
    };
    patch = extendLinkRow(row, linkFor);
    await load();
  };

  const ops: OpHandlers<Pick<PluginOnlySteamOps, 'translationsReload'>> = {
    translationsReload: async () => {
      await load();
      return { apps: data?.apps.size ?? 0 };
    },
  };

  return {
    ops,
    start(): void {
      run().catch((e: unknown) => {
        if (!signal.aborted) {
          console.warn('[LBK] library translations', e);
        }
      });
    },
    dispose(): void {
      patch?.dispose();
      patch = undefined;
    },
  };
}
