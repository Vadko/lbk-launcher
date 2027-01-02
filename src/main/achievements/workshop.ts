import fs from 'node:fs';
import path from 'node:path';
import { app, net } from 'electron';
import pLimit from 'p-limit';
import { GamesRepository } from '@/main/db/games-repository';
import { downloadAndExtractArchive } from '@/main/installer/download-and-extract';
import { getWorkshopAchievementsGameIds } from '@/main/utils/store-storage';
import type { Game } from '@/shared/types';
import { readAchievementStringsFromDir } from './install';
import {
  listStoredStrings,
  removeStringsOwnedBy,
  saveAchievementStrings,
} from './strings-store';
import { planWorkshopAchievements } from './workshop-plan';

async function installStrings(game: Game): Promise<boolean> {
  const workDir = path.join(app.getPath('temp'), `lbk-achievements-${game.id}`);
  const extractDir = path.join(workDir, 'extract');
  try {
    await fs.promises.rm(workDir, { recursive: true, force: true });
    await fs.promises.mkdir(workDir, { recursive: true });
    await downloadAndExtractArchive({
      game,
      type: 'achievements',
      archivePath: game.achievements_archive_path,
      archiveHash: game.achievements_archive_hash,
      downloadDir: workDir,
      extractDir,
    });
    const extracted = await readAchievementStringsFromDir(extractDir);
    if (extracted.length === 0) {
      console.warn(
        `[Achievements] Achievements archive of ${game.id} has no Ukrainian strings`
      );
      return false;
    }
    saveAchievementStrings(
      extracted,
      { gameId: game.id },
      game.achievements_archive_hash || null
    );
    return true;
  } catch (error) {
    // Tried again at the next start or Workshop change: a lost connection is no error.
    console.warn(`[Achievements] Workshop achievements of ${game.id} failed:`, error);
    return false;
  } finally {
    await fs.promises
      .rm(workDir, { recursive: true, force: true })
      .catch(() => undefined);
  }
}

async function reconcileNow(): Promise<boolean> {
  const wanted = new Set(getWorkshopAchievementsGameIds());
  const stored = listStoredStrings();
  const games = GamesRepository.getInstance().getGamesByIds([
    ...new Set([...wanted, ...stored.map((entry) => entry.gameId)]),
  ]);
  const plan = planWorkshopAchievements({ wanted, games, stored });
  const removed = removeStringsOwnedBy(new Set(plan.remove));
  // Nobody asked for this download, so a start without a connection must not log a failed one as an error.
  const installed = await Promise.all(
    (net.isOnline() ? plan.install : []).map(installStrings)
  );
  return removed || installed.some(Boolean);
}

const reconcileSerially = pLimit(1);

// Brings the stored strings in line with the Workshop subscriptions; true when the plugin needs a sync.
export function reconcileWorkshopAchievements(): Promise<boolean> {
  return reconcileSerially(reconcileNow);
}
