import type { LibraryApp, SteamGlobals } from './steam-globals';

export const NON_STEAM_APPID_MIN = 2147483648;
export const SHORTCUT_NAME = 'LBK Launcher';
// Steam lists an app as running only some seconds after RunGame.
const LAUNCH_GRACE_MS = 10_000;
// ELaunchSource of the library's own Play button.
const LAUNCH_SOURCE = 100;

export const isLbkShortcut = (app: LibraryApp): boolean =>
  app.appid >= NON_STEAM_APPID_MIN && app.display_name === SHORTCUT_NAME;

export interface LbkShortcut {
  // False when the library has no LBK to start.
  launch(): boolean;
  // Puts a running LBK in front, where gamescope leaves that to Steam alone.
  focus(): void;
}

export function createLbkShortcut(steam: SteamGlobals): LbkShortcut {
  const launch = { at: Number.NEGATIVE_INFINITY };

  // The same calls as Steam's own Resume button.
  const resume = ({ appid, gameid }: LibraryApp): void => {
    const ui = steam.SteamUIStore;
    ui?.NavigateToRunningApp?.();
    ui?.SetRunningApp?.(appid);
    if (gameid) {
      steam.SteamClient?.Apps?.RaiseWindowForGame?.(gameid);
    }
  };
  const running = (): LibraryApp | undefined =>
    steam.SteamUIStore?.RunningApps?.find(isLbkShortcut);

  return {
    launch() {
      const active = running();
      if (active) {
        resume(active);
        return true;
      }
      if (performance.now() - launch.at < LAUNCH_GRACE_MS) {
        return true;
      }
      const app = steam.collectionStore?.allGamesCollection?.allApps?.find(isLbkShortcut);
      const apps = steam.SteamClient?.Apps;
      if (!app?.gameid || !apps?.RunGame) {
        return false;
      }
      apps.RunGame(app.gameid, '', -1, LAUNCH_SOURCE);
      steam.SteamUIStore?.SetRunningApp?.(app.appid);
      launch.at = performance.now();
      return true;
    },
    focus() {
      const active = running();
      if (active) {
        resume(active);
      }
    },
  };
}
