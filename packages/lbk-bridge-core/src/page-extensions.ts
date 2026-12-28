import pWaitFor from 'p-wait-for';
import type { PropsPatch } from './props-patch';
import type { SteamGlobals } from './steam-globals';

const LOOK_INTERVAL_MS = 1000;
const GAME_PAGE = /^\/library\/app\/\d+/;

// 'taken' when another plugin has changed that component already.
export type ExtendPage = (document: Document) => PropsPatch | 'taken' | undefined;

export function createPageExtensions(steam: SteamGlobals, signal: AbortSignal) {
  const patches = new Set<PropsPatch>();

  const tryOnGamePage = (extend: ExtendPage): ReturnType<ExtendPage> => {
    for (const window of steam.SteamUIStore?.WindowStore?.SteamUIWindows ?? []) {
      const document = window.BrowserWindow?.document;
      if (document && GAME_PAGE.test(window.History?.location?.pathname ?? '')) {
        const done = extend(document);
        if (done) {
          return done;
        }
      }
    }
    return undefined;
  };

  return {
    // A component's class is reachable only through a mounted one; once extended it serves every later page.
    async add(extend: ExtendPage, onError: (reason: unknown) => void): Promise<boolean> {
      // No signal option: p-wait-for leaves a listener on it after every pause, and this wait may never end.
      const patch = await pWaitFor(
        () => {
          if (signal.aborted) {
            return pWaitFor.resolveWith(null);
          }
          try {
            const done = tryOnGamePage(extend);
            return done !== undefined && pWaitFor.resolveWith(done);
          } catch (e) {
            onError(e);
            return false;
          }
        },
        { interval: LOOK_INTERVAL_MS }
      );
      if (patch === 'taken') {
        console.warn('[LBK] Another plugin has already changed this part of the page');
      }
      if (!patch || patch === 'taken') {
        return false;
      }
      patches.add(patch);
      return true;
    },
    refresh(): void {
      for (const patch of patches) {
        patch.refresh();
      }
    },
    dispose(): void {
      for (const patch of patches) {
        patch.dispose();
      }
      patches.clear();
    },
  };
}
