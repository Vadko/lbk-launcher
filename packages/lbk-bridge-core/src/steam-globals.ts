import type { Apps } from '@decky/ui/dist/globals/steam-client/App';
import { G } from '@mobily/ts-belt';

// Decky types imageType as 'jpg' | 'png'; the setArtwork op also accepts 'jpeg'.
export interface SteamApps
  extends Pick<
    Apps,
    | 'SetAppLaunchOptions'
    | 'GetDownloadedWorkshopItems'
    | 'SubscribeWorkshopItem'
    | 'AddShortcut'
    | 'SetShortcutName'
    | 'SetShortcutExe'
    | 'SetShortcutStartDir'
    | 'SetShortcutIcon'
    | 'SetShortcutLaunchOptions'
    | 'ClearCustomArtworkForApp'
  > {
  SetCustomArtworkForApp(
    appId: number,
    base64: string,
    imageType: string,
    assetType: number
  ): Promise<void>;
  RunGame?(gameId: string, launchOptions: string, option: number, source: number): void;
  // Decky types it as a number; Steam's own code passes the gameid string.
  RaiseWindowForGame?(gameId: string | number): unknown;
}

export interface LibraryApp {
  appid: number;
  display_name?: string;
  gameid?: string;
}

export const isLibraryApp = (value: unknown): value is LibraryApp =>
  G.isObject(value) && G.isNumber(value.appid);

interface SteamCollection {
  id: string;
  allApps: LibraryApp[];
}

interface CollectionStore {
  allGamesCollection?: { allApps?: LibraryApp[] } | null;
  GetUserCollectionsByName(name: string): SteamCollection[] | null | undefined;
  NewUnsavedCollection(name: string, filter: null, apps: LibraryApp[]): SteamCollection;
  SaveCollection(collection: SteamCollection): Promise<void>;
  AddOrRemoveApp(appIds: number[], add: boolean, collectionId: string): Promise<void>;
}

interface AppDetailsStore {
  GetAppDetails?: (appId: number) => { achievements?: unknown } | null | undefined;
}

interface SteamWindow {
  BrowserWindow?: { document?: Document } | null;
  History?: { location?: { pathname?: string } } | null;
}

interface SteamUIStore {
  // The one field @decky/ui declares; without it TypeScript refuses the global as unrelated.
  GetFocusedWindowInstance?: unknown;
  RunningApps?: readonly LibraryApp[];
  SetRunningApp?: (appid: number) => void;
  NavigateToRunningApp?: () => void;
  WindowStore?: { SteamUIWindows?: readonly SteamWindow[] } | null;
}

interface DeckyBackend {
  call?: (route: string, ...args: unknown[]) => Promise<unknown>;
}

export interface BridgeHandle {
  host?: string;
  // `successor` is the host of the copy that takes over; copies built before it was added ignore it.
  dispose?: (successor?: string) => void;
}

// Steam's SharedJSContext globals; every one is optional because Steam creates them lazily.
export interface SteamGlobals {
  SteamClient?: {
    Apps?: SteamApps | null;
    URL?: {
      // @decky/ui types this as the DOM's URL; without a field of that TypeScript refuses the global as unrelated.
      href?: unknown;
      ExecuteSteamURL?: (url: string) => void;
    } | null;
    System?: { OpenInSystemBrowser?: (url: string) => void } | null;
  } | null;
  SteamUIStore?: SteamUIStore | null;
  collectionStore?: CollectionStore | null;
  appDetailsStore?: AppDetailsStore | null;
  appDetailsCache?: object | null;
  NotificationStore?: object | null;
  appActivityStore?: unknown;
  webpackChunksteamui?: unknown[];
  document?: { getElementById(id: string): object | null };
  DeckyBackend?: DeckyBackend | null;
  localStorage?: Pick<Storage, 'getItem' | 'setItem'>;
  __LBK_BRIDGE__?: BridgeHandle;
  window?: SteamGlobals;
}

export function steamGlobals(): SteamGlobals {
  return globalThis;
}

export type AnyFn = (this: unknown, ...args: unknown[]) => unknown;

// G.isFunction narrows to an untyped callable; AnyFn keeps the calls typed.
export const isFn = (value: unknown): value is AnyFn => G.isFunction(value);
