import { F } from '@mobily/ts-belt';
import { appEvents } from '@/main/app-events';
import type { GameLinkTarget } from '@/shared/game-link-target';
import { GamesRepository } from './db/games-repository';
import { invokeViaPlugin, isPluginConnected } from './steam-bridge-server/bridge-server';
import { PluginBridgeError } from './steam-bridge-server/protocol';
import { buildTranslationsFile, isPublicGame } from './steam-library-file';
import { isWindows } from './utils/platform';
import { writeBridgePluginData } from './utils/plugin-data';
import { readHideAiTranslations } from './utils/store-storage';
import { getMainWindow, sendToReadyPage, showMainWindow } from './window';

const SYNC_DELAY_MS = 2000;
// Someone downloads a translation every few minutes, and each write is the whole file.
const COUNTERS_INTERVAL_MS = 30 * 60_000;

interface SyncState {
  writtenStamp: string | null;
  countersTimer: NodeJS.Timeout | null;
  countersDueAt: number;
}

const state: SyncState = { writtenStamp: null, countersTimer: null, countersDueAt: 0 };

async function reloadPlugin(): Promise<void> {
  if (!isPluginConnected()) {
    return;
  }
  try {
    await invokeViaPlugin('translationsReload', {});
  } catch (error) {
    // The plugin of an older LBK runs until the next Steam restart.
    if (!(error instanceof PluginBridgeError && error.code === 'outdated')) {
      console.warn('[SteamBridge] Library translations reload failed:', error);
    }
  }
}

async function syncTranslations(): Promise<void> {
  try {
    const { games } = GamesRepository.getInstance().getGames({
      hideAiTranslations: readHideAiTranslations(),
    });
    const file = buildTranslationsFile(games);
    if (file.stamp === state.writtenStamp) {
      return;
    }
    writeBridgePluginData('translations.json', file);
    state.writtenStamp = file.stamp;
    await reloadPlugin();
  } catch (error) {
    console.warn('[SteamBridge] Library translations sync failed:', error);
  }
}

const syncSoon = F.debounce(() => void syncTranslations(), SYNC_DELAY_MS);

function syncCounters(): void {
  state.countersTimer ??= setTimeout(
    () => {
      state.countersTimer = null;
      state.countersDueAt = performance.now() + COUNTERS_INTERVAL_MS;
      void syncTranslations();
    },
    Math.max(SYNC_DELAY_MS, state.countersDueAt - performance.now())
  );
}

// Windows refuses focus without recent input. Lower levels go behind the taskbar, so below Big Picture.
function raiseAboveSteam(): void {
  if (isWindows()) {
    const window = getMainWindow();
    window?.setAlwaysOnTop(true, 'screen-saver');
    window?.setAlwaysOnTop(false);
  }
}

function openFromSteam(gameId: string, accept: () => void): void {
  try {
    const game = GamesRepository.getInstance().getGameById(gameId);
    if (!game || !isPublicGame(game)) {
      return;
    }
    showMainWindow();
    raiseAboveSteam();
    sendToReadyPage('navigate-to-game', { gameId } satisfies GameLinkTarget);
    accept();
  } catch (error) {
    console.warn('[SteamBridge] Open request failed:', error);
  }
}

// Call from app startup, inside the single-instance branch.
export const startSteamLibraryTranslations = F.once((): void => {
  appEvents.on('catalog-changed', syncSoon);
  appEvents.on('counters-changed', syncCounters);
  appEvents.on('hide-ai-changed', syncSoon);
  appEvents.on('language-changed', syncSoon);
  appEvents.on('plugin-connection', (connected) => {
    if (connected) {
      void reloadPlugin();
    }
  });
  appEvents.on('steam-open-request', openFromSteam);
  syncSoon();
});
