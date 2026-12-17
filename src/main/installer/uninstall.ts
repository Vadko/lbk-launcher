import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { t } from '@/shared/i18n/i18n';
import type { ComponentChoices, Game } from '../../shared/types';
import { syncAchievementsToPlugin } from '../achievements';
import { removeInstalledAchievements } from '../achievements/install';
import { removeSteamArtwork } from '../utils/steam-artwork';
import { artworkTargetForGame } from '../wine/bottle-steam';
import {
  BACKUP_SUFFIX,
  cleanupEmptyDirectories,
  findBackupDir,
  restoreBackupLegacy,
  restoreBackupNew,
  restoreSidecarBackups,
} from './backup';
import {
  checkInstallation,
  deleteCachedInstallationInfo,
  saveInstallationInfo,
} from './cache';
import { deleteDirectory, deleteFileAndCleanupDirs } from './files';
import { findInstallationInfoFile, withComponentChoices } from './installation-info';
import { resignMacBundles } from './mac-codesign';
import { runUninstaller } from './platform';
import { removeSteamLaunchOptions } from './remove-steam-launch-options';

const unlink = promisify(fs.unlink);

/**
 * Uninstall translation. Runs the bundled uninstaller (if any) first, then
 * restores backups and removes leftover translation files. Falls back to manual
 * cleanup if the uninstaller fails.
 */
export async function uninstallTranslation(game: Game): Promise<void> {
  try {
    console.log(`[Installer] Uninstalling translation for: ${game.id}`);

    const installInfo = await checkInstallation(game);
    if (!installInfo) {
      throw new Error(t('uninstall.notInstalled'));
    }

    const gamePath = installInfo.gamePath;

    // No existsSync here: runUninstaller resolves the transliterated name itself.
    if (installInfo.installerPath) {
      console.log(`[Uninstaller] Running uninstaller: ${installInfo.installerPath}`);
      try {
        await runUninstaller(installInfo.installerPath, installInfo.protonPath);
        console.log(`[Uninstaller] Uninstaller completed successfully`);
      } catch (uninstallerError) {
        console.error('[Installer] Uninstaller failed:', uninstallerError);
        console.log('[Installer] Proceeding with manual cleanup...');
      }
    }

    const backupDir = findBackupDir(gamePath);

    let allFilesToDelete: string[] = [];

    if (installInfo.components) {
      if (installInfo.components.text?.installed) {
        allFilesToDelete.push(...installInfo.components.text.files);
      }
      if (installInfo.components.voice?.installed) {
        allFilesToDelete.push(...installInfo.components.voice.files);
      }
      // Achievements live in userData (legacy installs: Steam's appcache), not the game dir.
      if (installInfo.components.achievements?.installed) {
        await removeInstalledAchievements(
          installInfo.gameId,
          installInfo.components.achievements
        );
        void syncAchievementsToPlugin();
      }
    } else if (installInfo.installedFiles?.length) {
      allFilesToDelete = installInfo.installedFiles;
    }

    if (allFilesToDelete.length > 0) {
      console.log(`[Installer] Deleting ${allFilesToDelete.length} installed files...`);
      for (const relativePath of allFilesToDelete) {
        const filePath = path.join(gamePath, relativePath);
        await deleteFileAndCleanupDirs(filePath, gamePath);
      }
    }

    if (installInfo.hasBackup !== false) {
      if (fs.existsSync(backupDir)) {
        // Copies only, and the folder goes once every original is back, so an uninstall that fails midway can run again
        await restoreBackupLegacy(backupDir, gamePath);
        await restoreSidecarBackups(gamePath, allFilesToDelete);
        await deleteDirectory(backupDir);
      } else {
        await restoreBackupNew(gamePath, allFilesToDelete);
      }
    }

    await cleanupEmptyDirectories(gamePath, gamePath);

    try {
      await resignMacBundles(gamePath, allFilesToDelete);
    } catch (error) {
      console.warn('[Uninstall] Could not re-sign macOS bundle after restore:', error);
    }

    const infoPath = findInstallationInfoFile(gamePath);
    if (fs.existsSync(infoPath)) {
      await unlink(infoPath);
    }
    await deleteCachedInstallationInfo(game.id);

    // Gated on the platform, so removing an Epic copy keeps Steam's covers.
    if (game.steam_app_id && installInfo.installedPlatform === 'steam') {
      try {
        await removeSteamArtwork(game.steam_app_id, artworkTargetForGame(gamePath));
      } catch (artworkError) {
        console.warn('[Uninstall] Could not revert Steam artwork:', artworkError);
      }
      await removeSteamLaunchOptions(game, gamePath);
    }

    console.log(`[Installer] Translation for ${game.id} uninstalled successfully`);
  } catch (error) {
    console.error('[Installer] Uninstall error:', error);
    throw new Error(
      t('uninstall.failed', {
        error: error instanceof Error ? error.message : t('common.unknownError'),
      })
    );
  }
}

/**
 * Remove individual components (voice / achievements) without uninstalling the
 * full translation. Updates the saved installation info to reflect the new state.
 */
export async function removeComponents(
  game: Game,
  componentsToRemove: { voice?: boolean; achievements?: boolean },
  choices: ComponentChoices | undefined
): Promise<void> {
  try {
    console.log(`[Installer] Removing components for: ${game.id}`, componentsToRemove);

    const installInfo = await checkInstallation(game);
    if (!installInfo) {
      throw new Error(t('uninstall.notInstalled'));
    }

    const gamePath = installInfo.gamePath;

    if (componentsToRemove.voice && installInfo.components?.voice?.installed) {
      for (const relativePath of installInfo.components.voice.files) {
        const filePath = path.join(gamePath, relativePath);
        await restoreOrDeleteFile(filePath);
      }
      try {
        await resignMacBundles(gamePath, installInfo.components.voice.files);
      } catch (error) {
        console.warn('[Uninstall] Could not re-sign macOS bundle after restore:', error);
      }
      installInfo.components.voice = { installed: false, files: [] };
    }

    if (
      componentsToRemove.achievements &&
      installInfo.components?.achievements?.installed
    ) {
      await removeInstalledAchievements(
        installInfo.gameId,
        installInfo.components.achievements
      );
      void syncAchievementsToPlugin();
      installInfo.components.achievements = { installed: false, files: [] };
    }

    await saveInstallationInfo(
      gamePath,
      withComponentChoices(installInfo, choices, installInfo)
    );
    console.log(`[Installer] Components removed successfully for ${game.id}`);
  } catch (error) {
    console.error('[Installer] Error removing components:', error);
    throw new Error(
      t('uninstall.removeComponentsFailed', {
        error: error instanceof Error ? error.message : t('common.unknownError'),
      })
    );
  }
}

/**
 * Restore a file from backup (new `.lbk-backup/` dir or legacy `_backup`
 * suffix) or delete it if no backup exists.
 */
async function restoreOrDeleteFile(
  filePath: string,
  backupBaseDir?: string
): Promise<void> {
  const fileName = path.basename(filePath);
  const fileDir = path.dirname(filePath);

  const newBackupDir = backupBaseDir || findBackupDir(fileDir);
  const newBackupPath = path.join(newBackupDir, fileName);

  const legacyBackupPath = filePath + BACKUP_SUFFIX;

  try {
    if (fs.existsSync(newBackupPath)) {
      if (fs.existsSync(filePath)) {
        await unlink(filePath);
      }
      await fs.promises.rename(newBackupPath, filePath);
      console.log(`[Installer] Restored from backup dir: ${fileName}`);
      return;
    }

    if (fs.existsSync(legacyBackupPath)) {
      if (fs.existsSync(filePath)) {
        await unlink(filePath);
      }
      await fs.promises.rename(legacyBackupPath, filePath);
      console.log(`[Installer] Restored from legacy backup: ${fileName}`);
      return;
    }

    if (fs.existsSync(filePath)) {
      await unlink(filePath);
      console.log(`[Installer] Deleted (no backup): ${fileName}`);
    }
  } catch (error) {
    console.warn(`[Installer] Failed to restore/delete ${filePath}:`, error);
  }
}
