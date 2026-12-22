import type { AdEventType } from '@/main/ad-events';
import type {
  BannerData,
  GameBannersResult,
  ImpressionType,
} from '@/main/db/banners-api';
import type { Database } from '../lib/database.types';
import type { DeepLinkTarget } from './game-link-target';
import type { GameReviewsAPI } from './game-reviews-api-types';
import type { InstallerAPI } from './installer-api-types';
import type {
  AchievementsDelivery,
  ApplyPendingLaunchOptionsResult,
  SteamPluginHostAPI,
} from './plugin-host-types';
import type { ResourcesAPI } from './resources';
import type { SnowmanAPI } from './snowman-types';
import type { TranslationRequestsAPI } from './translation-requests-types';
import type { UpdaterAPI } from './updater-api-types';
import type { WineAPI, WinePrefixRef } from './wine-types';

export type Platform = Database['public']['Enums']['install_source'];
export type BannerType = Database['public']['Enums']['banner_type'];
export type FeedbackType = Database['public']['Enums']['feedback_type'];
export type InstallPath = Database['public']['CompositeTypes']['install_path_entry'];
type GamesRow = Database['public']['Tables']['games']['Row'];
// Columns the launcher never loads or stores: every archive's file list, the server's FTS column and the admin milestone watermarks
type UnloadedGameColumn =
  | Extract<keyof GamesRow, `${string}_file_list`>
  | keyof Pick<
      GamesRow,
      'name_fts' | 'last_download_milestone' | 'last_subscriber_milestone'
    >;
export type Game = Omit<GamesRow, UnloadedGameColumn>;
export type SortOrderType = 'name' | 'downloads' | 'newest' | 'updated' | 'subscribers';

export type SpecialFilterType =
  | 'installed-translations'
  | 'installed-games'
  | 'available-in-steam'
  | 'owned-gog-games'
  | 'owned-epic-games'
  | 'installed-xbox-games'
  | 'favorite-translations';

export type ContentTypeFilterType = 'with-achievements' | 'with-voice' | 'from-workshop';

export type TranslationTypeFilterType = 'manual' | 'ai' | 'ai-edited';

export type FacetRow = Pick<
  Game,
  | 'id'
  | 'slug'
  | 'steam_app_id'
  | 'status'
  | 'team'
  | 'steam_tag_ids'
  | 'ai'
  | 'kind'
  | 'achievements_archive_path'
  | 'voice_archive_path'
  | 'voice_progress'
>;

export type LibraryFilterType = Exclude<
  SpecialFilterType,
  'installed-translations' | 'favorite-translations'
>;
export type LibraryMemberships = Record<LibraryFilterType, ReadonlySet<string>>;

export type LinkApp = 'telegram' | 'discord' | 'steam' | 'epic';

export type DiscountStore = 'steam' | 'gog' | 'egs';

export interface StoreDiscount {
  store: DiscountStore;
  steamAppId: number;
  percent: number;
  endsAt: number | null;
}

export interface NewsFeedItem {
  id: string;
  postId: number;
  url: string;
  title?: string;
  content?: string;
  publishedAt: string;
}

export type NewsFeedCursor = Pick<NewsFeedItem, 'publishedAt' | 'postId'>;

export type NewsFeedFilter = 'games-80' | 'news' | 'sales';

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export interface GamePath {
  platform: Platform;
  path: string;
  exists: boolean;
  // Set when the copy lives in a Wine prefix (a CrossOver bottle on a Mac)
  wine?: WinePrefixRef;
}

interface InstallationComponent {
  installed: boolean;
  files: string[]; // Relative paths of installed files for this component
  // Source archive hash; a match on update means the re-install can be skipped.
  archiveHash?: string;
}

// `files` is empty for new installs; legacy installs list the .bin copied into appcache/stats.
export interface AchievementsComponent extends InstallationComponent {
  appIds?: number[];
}

export interface InstallationInfo {
  gameId: string;
  version: string;
  installedAt: string;
  gamePath: string;
  hasBackup?: boolean;
  hasInstallError?: boolean; // True if installation was attempted but failed
  protonPath?: string; // For Linux Proton installations
  isCustomPath?: boolean; // True if installed via manual folder selection (not auto-detected Steam path)
  installerPath?: string; // Path to the installer executable (if used)
  installedFiles?: string[]; // Legacy: Relative paths of all installed files (kept for migration)
  installedPlatform?: Platform; // Platform on which the localization was installed (steam, epic, gog, etc.)
  // The artwork box of the last install dialog that offered Steam artwork; absent until one did.
  steamArtwork?: boolean;
  // The component boxes of the last install dialog, only those it let the player toggle; absent in an older record.
  componentChoices?: ComponentChoices;
  components?: {
    text: InstallationComponent;
    voice?: InstallationComponent;
    achievements?: AchievementsComponent;
  };
}

export interface ConflictingTranslation {
  gameId: string;
  gameName: string;
  team: string | null;
  version: string;
  gamePath: string;
}

export interface DownloadProgress {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  bytesPerSecond: number;
  timeRemaining: number; // in seconds
}

export type InstallationStatusTone = 'error' | 'waiting' | 'retry';

export interface RunInstallerRequest {
  gameId: string;
  gameName: string;
  installerPath: string;
  isExe: boolean;
  protons?: Array<{ name: string; path: string }>;
  // The Wine bottle the installer runs in, by the name its launcher shows
  wineBottle?: string;
  // Preselected: the Proton this game's installer last ran with, else the first one.
  protonPath?: string;
}

export interface RunInstallerDecision {
  run: boolean;
  protonPath?: string;
}

export interface InstallationStatus {
  message: string;
  progress?: number;
  phase?: 'download' | 'install';
  tone?: InstallationStatusTone;
}

export interface InstallResult {
  success: boolean;
  paused?: boolean;
  // Launch options were queued and get written on the next Steam exit.
  launchOptionsQueued?: boolean;
  /**
   * The launch options could not be written for a reason restarting Steam
   * won't fix. The install itself succeeded; without them the translation
   * runs unmodded, so it is surfaced rather than only logged.
   */
  launchOptionsError?: string;
  // What the player should know about the args written into Epic Games Launcher.
  eglLaunchOptionsNotes?: string[];
  // Set only when achievement strings were installed.
  achievementsDelivery?: AchievementsDelivery;
  error?: {
    message: string;
    needsManualSelection?: boolean;
    isRateLimit?: boolean;
    isNetworkError?: boolean;
  };
}

export interface ComponentChoices {
  voice?: boolean;
  achievements?: boolean;
}

export interface InstallOptions {
  createBackup: boolean;
  installText: boolean;
  installVoice: boolean;
  installAchievements: boolean;
  installSteamArtwork: boolean;
  platform: Platform | 'auto';
  // The prefix of the chosen copy, null for the native one; absent lets main pick the first found
  winePrefix?: string | null;
  // Sent only by the install dialog, so an install without it keeps the record's earlier choices
  componentChoices?: ComponentChoices;
}

export interface PausedDownloadState {
  gameId: string;
  // Both absent in a state paused by a launcher before 2.27
  archivePath?: string;
  url: string;
  urlExpiresAt?: number;
  outputPath: string;
  pausedAt: string;
  options: InstallOptions;
  customGamePath?: string;
}

export interface GetGamesParams {
  searchQuery?: string;
  statuses?: string[];
  authors?: string[];
  tagIds?: number[];
  showAdultGames?: boolean;
  hideAiTranslations?: boolean;
  sortOrder?: SortOrderType;
  limit?: number;
  // Each translation where it falls in the order, instead of a game's translations together
  flat?: boolean;
}

export interface GetGamesResult {
  games: Game[];
  total: number;
}

export interface TagOption {
  tagid: number;
  name: string;
  count: number;
}

export interface DetectedGameInfo {
  platform: Database['public']['Enums']['install_source'];
  path: string;
  exists: boolean;
}

export interface DetectedGame {
  gameId: string;
  platform: Database['public']['Enums']['install_source'];
  path: string;
}

interface LaunchGameResult {
  success: boolean;
  error?: string;
}

export type SteamBridgeFailure =
  | 'cef-unavailable'
  | 'steam-not-running'
  | 'failed'
  | 'cef-blocked'
  | 'millennium-plugin-pending'
  | 'millennium-outdated';

export type SteamLibraryFailure = SteamBridgeFailure | 'library-unavailable';

export type SteamCollectionSyncFailure =
  | SteamLibraryFailure
  | 'no-translated-games'
  | 'no-matches';

export interface ElectronAPI
  extends SteamPluginHostAPI,
    GameReviewsAPI,
    TranslationRequestsAPI,
    InstallerAPI,
    UpdaterAPI,
    ResourcesAPI,
    WineAPI,
    SnowmanAPI {
  fetchGames: (params?: GetGamesParams) => Promise<GetGamesResult>;
  fetchSearchMatchIds: (searchQuery: string) => Promise<string[] | null>;
  checkStoreLibraries: () => Promise<boolean>;
  onStoreLibraryChanged: (callback: () => void) => () => void;
  fetchGamesByIds: (
    gameIds: string[],
    searchQuery?: string,
    showAiTranslations?: boolean,
    sortOrder?: SortOrderType
  ) => Promise<Game[]>;
  fetchRecommendedGames: (
    gameId: string,
    limit?: number,
    hideAiTranslations?: boolean
  ) => Promise<Game[]>;
  syncKurinGames: () => Promise<string[]>;
  getAllInstalledGamePaths: () => Promise<string[]>;
  getDetectedGames: () => Promise<DetectedGame[]>;
  getAvailableProtons: () => Promise<Array<{ name: string; path: string }>>;
  findGamesByInstallPaths: (
    installPaths: string[],
    searchQuery?: string,
    showAiTranslations?: boolean,
    sortOrder?: SortOrderType
  ) => Promise<GetGamesResult>;
  getSteamLibraryAppIds: () => Promise<number[]>;
  findGamesBySteamAppIds: (
    steamAppIds: number[],
    searchQuery?: string,
    hideAiTranslations?: boolean,
    sortOrder?: SortOrderType
  ) => Promise<GetGamesResult>;
  findGamesByTitles: (
    titles: string[],
    searchQuery?: string,
    hideAiTranslations?: boolean,
    sortOrder?: SortOrderType
  ) => Promise<GetGamesResult>;
  getGogLibrary: () => Promise<string[]>;
  getEpicLibrary: () => Promise<string[]>;
  getXboxInstalledPaths: () => Promise<string[]>;
  findGamesByXboxPaths: (
    folderNames: string[],
    searchQuery?: string,
    hideAiTranslations?: boolean,
    sortOrder?: SortOrderType
  ) => Promise<GetGamesResult>;
  detectGamePlatforms: (game: Game) => Promise<GamePath[]>;
  showItemInFolder: (filePath: string) => Promise<{ success: boolean; error?: string }>;
  setGameVisibility: (gameId: string, hidden: boolean) => Promise<boolean>;
  getAllInstalledGameIds: () => Promise<string[]>;
  removeOrphanedMetadata: (gameIds: string[]) => Promise<{ success: boolean }>;
  fetchNewsFeed: (
    filter: NewsFeedFilter,
    before?: NewsFeedCursor
  ) => Promise<NewsFeedItem[]>;
  openExternal: (url: string) => Promise<{ success: boolean; error?: string }>;
  selectGameFolder: () => Promise<string | null>;
  // Real-time updates (managed automatically in the main process)
  onGameUpdated: (callback: (game: Game) => void) => () => void;
  onGameCountersUpdated: (callback: (games: Game[]) => void) => () => void;
  onGameRemoved: (callback: (gameId: string) => void) => () => void;
  isGameTombstoned: (gameId: string) => Promise<boolean>;
  onGameTombstoned: (callback: (gameId: string) => void) => () => void;
  // Game detection
  onSteamLibraryChanged?: (callback: () => void) => () => void;
  onTestGamesChanged?: (callback: () => void) => () => void; // DEV ONLY
  onInstalledGamesChanged?: (callback: () => void) => () => void;
  // Game launcher
  launchGame: (game: Game) => Promise<LaunchGameResult>;
  openAppLink: (app: LinkApp, url: string) => Promise<void>;
  // The app that knows the link, Steam or Epic, else the browser
  openLinkInApp: (url: string) => Promise<void>;
  // Steam integration
  applyPendingLaunchOptions: (game: Game) => Promise<ApplyPendingLaunchOptionsResult>;
  /**
   * Create or update the Steam library collection «З українізаторами» (games
   * with translations) with every owned game that has a translation in the
   * catalog. Re-running it also drops games whose translation disappeared
   * since the last sync.
   */
  syncSteamTranslatedCollection: () => Promise<
    | { ok: true; total: number }
    | { ok: false; reason: SteamCollectionSyncFailure; error?: string }
  >;
  /**
   * Add (or update) LBK Launcher itself as a non-Steam shortcut in the
   * user's Steam library, with name/icon/artwork — so it's launchable from
   * Big Picture / Steam Deck Gaming Mode. Safe to call repeatedly: reuses
   * the shortcut it created before instead of adding a duplicate.
   */
  addLbkLauncherToSteamLibrary: () => Promise<
    { ok: true } | { ok: false; reason: SteamLibraryFailure; error?: string }
  >;
  // Version
  getVersion: () => string;
  // E2E test mode — disables analytics/tracking
  isE2E: () => boolean;
  // Platform
  getPlatform: () => string;
  // Hardware info from Node `os` module — accurate, no Chromium 8GB cap.
  getSystemInfo: () => { totalRamGB: number; cpuCount: number };
  // Machine ID - for subscription tracking
  getMachineId: () => Promise<string | null>;
  // Track subscription events
  trackSubscription: (
    gameId: string,
    action: 'subscribe' | 'unsubscribe'
  ) => Promise<{ success: boolean; error?: string }>;
  // Track support click events
  trackSupportClick: (gameId: string) => Promise<{ success: boolean; error?: string }>;
  setLike: (gameId: string, liked: boolean) => Promise<string[]>;
  // Subscribe/unsubscribe from a Workshop translation without opening Steam
  setWorkshopSubscription: (
    gameId: string,
    appId: number,
    workshopId: string,
    subscribe: boolean
  ) => Promise<{ ok: true } | { ok: false; reason: SteamBridgeFailure; error?: string }>;
  /** Which Workshop translations from the catalog are already on disk; null — no bridge */
  listInstalledWorkshopGames: () => Promise<string[] | null>;
  /** Whether it's present on disk; null — CEF bridge unavailable, no answer */
  isWorkshopItemDownloaded: (
    appId: number,
    workshopId: string
  ) => Promise<boolean | null>;
  // Navigating to the Workshop counts as a download
  trackWorkshopOpen: (
    gameId: string,
    isFirstSession?: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  // Track failed search (0 results)
  trackFailedSearch: (query: string) => Promise<{ success: boolean; error?: string }>;
  submitLogs: (
    message: string,
    crashReason?: string
  ) => Promise<{ success: boolean; error?: string }>;
  // Deep link handling
  onDeepLink: (callback: (data: DeepLinkTarget) => void) => () => void;
  findDeepLinkGameId: (slug: string, team: string) => Promise<string | null>;
  /** Tell main the renderer's IPC listeners are registered (flushes a buffered deep link). */
  notifyReady: () => void;
  // Sync status
  onSyncStatus: (callback: (status: 'syncing' | 'ready' | 'error') => void) => () => void;
  getSyncStatus: () => Promise<'syncing' | 'ready' | 'error'>;
  // Banner API
  fetchPromoBanner: () => Promise<BannerData | null>;
  fetchBannersForGame: (gameId: string, gameSlug: string) => Promise<GameBannersResult>;
  recordPromoBannerImpression: (params: {
    campaignId: string;
    impressionType: ImpressionType;
    gameSlug?: string;
  }) => Promise<boolean>;
  recordBannerImpression: (
    bannerId: string,
    impressionType?: ImpressionType
  ) => Promise<boolean>;
  recordAdEvent: (serveId: string, type: AdEventType) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
