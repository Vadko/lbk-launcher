import { F } from '@mobily/ts-belt';
import { appEvents } from '@/main/app-events';
import type { GameLinkTarget } from '@/shared/game-link-target';
import { isPublicGame, readSteamLibraryRows } from './db/steam-library-rows';
import { invokeViaPlugin, isPluginConnected } from './steam-bridge-server/bridge-server';
import { PluginBridgeError } from './steam-bridge-server/protocol';
import { buildTranslationsFile } from './steam-library-file';
import { isWindows } from './utils/platform';
import { writeBridgePluginData } from './utils/plugin-data';
import { readHideAiTranslations } from './utils/store-storage';
import { getMainWindow, sendToReadyPage, showMainWindow } from './window';

const SYNC_DELAY_MS = 2000;
// Someone downloads a translation every few minutes, and each write is the whole file.
const COUNTERS_INTERVAL_MS = 30 * 60_000;

let writtenStamp: string | null = null;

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
    const file = buildTranslationsFile(readSteamLibraryRows(readHideAiTranslations()));
    if (file.stamp === writtenStamp) {
      return;
    }
    writeBridgePluginData('translations.json', file);
    writtenStamp = file.stamp;
    await reloadPlugin();
  } catch (error) {
    console.warn('[SteamBridge] Library translations sync failed:', error);
  }
}

const syncSoon = F.debounce(() => void syncTranslations(), SYNC_DELAY_MS);

let countersTimer: NodeJS.Timeout | undefined;
let countersDueAt = 0;

function syncCounters(): void {
  countersTimer ??= setTimeout(
    () => {
      countersTimer = undefined;
      countersDueAt = performance.now() + COUNTERS_INTERVAL_MS;
      void syncTranslations();
    },
    Math.max(SYNC_DELAY_MS, countersDueAt - performance.now())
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
    if (!isPublicGame(gameId)) {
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
