import { promises as fs } from 'node:fs';
import { F } from '@mobily/ts-belt';
import { appEvents } from '@/main/app-events';
import changelog from '@/shared/changelog.json';
import { reloadPluginData } from './steam-bridge-server/reload-plugin-data';
import { buildLbkPageFile } from './steam-lbk-page-file';
import { writeBridgePluginData } from './utils/plugin-data';
import { resolveResource } from './utils/theme';

// The language itself loads after its event.
const SYNC_DELAY_MS = 300;

const state: { writtenStamp: string | null } = { writtenStamp: null };

async function syncLbkPage(): Promise<void> {
  try {
    const picture = await fs.readFile(resolveResource('steam-shortcut/news.jpg'));
    const file = buildLbkPageFile(
      changelog,
      `data:image/jpeg;base64,${picture.toString('base64')}`
    );
    if (file.stamp === state.writtenStamp) {
      return;
    }
    writeBridgePluginData('lbk-page.json', file);
    state.writtenStamp = file.stamp;
    await reloadPluginData('lbkPageReload');
  } catch (error) {
    console.warn('[SteamBridge] LBK page sync failed:', error);
  }
}

const syncSoon = F.debounce(() => void syncLbkPage(), SYNC_DELAY_MS);

// Call from app startup, inside the single-instance branch.
export const startSteamLbkPage = F.once((): void => {
  appEvents.on('language-changed', syncSoon);
  appEvents.on('plugin-connection', (connected) => {
    if (connected) {
      void reloadPluginData('lbkPageReload');
    }
  });
  syncSoon();
});
