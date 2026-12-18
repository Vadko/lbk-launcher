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
  BACKUP_DIR_NAME,
  BACKUP_DIR_NAME_LEGACY,
  cleanupEmptyDirectories,
  copyBackupsBack,
  dropBackups,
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
import {
  componentFiles,
  findInstallationInfoFile,
  recordedFiles,
  withComponentChoices,
} from './installation-info';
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

    const allFilesToDelete = recordedFiles(installInfo);

    // Achievements live in userData (legacy installs: Steam's appcache), not the game dir.
    if (installInfo.components?.achievements?.installed) {
      await removeInstalledAchievements(
        installInfo.gameId,
        installInfo.components.achievements
      );
      void syncAchievementsToPlugin();
    }

    await deleteInstalledFiles(gamePath, allFilesToDelete);

    // The folder is read whatever the record says: a reinstall with backups off records none, yet the originals an earlier install kept are there
    if (fs.existsSync(backupDir)) {
      // Copies only, so an uninstall that fails midway can run again
      await restoreBackupLegacy(backupDir, gamePath);
      await restoreSidecarBackups(gamePath, allFilesToDelete);
      // Every original is back: a folder that will not go must not fail the uninstall, whose retry would delete them again
      await deleteDirectory(backupDir).catch((error) => {
        console.warn('[Uninstall] Could not delete the backup folder:', error);
      });
    } else if (installInfo.hasBackup !== false) {
      await restoreBackupNew(gamePath, allFilesToDelete);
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

    // A file the text also ships stays as it is with its backup: removing the translation restores it
    const textFiles = new Set(
      componentFiles(installInfo.components?.text).map((file) => path.normalize(file))
    );
    const voiceFiles =
      componentsToRemove.voice && installInfo.components?.voice?.installed
        ? installInfo.components.voice.files.filter(
            (file) => !textFiles.has(path.normalize(file))
          )
        : [];
    if (componentsToRemove.voice && installInfo.components?.voice?.installed) {
      await deleteInstalledFiles(gamePath, voiceFiles);
      await copyBackupsBack(gamePath, voiceFiles);
      try {
        await resignMacBundles(gamePath, voiceFiles);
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
    // Spent only once the record no longer lists the voice, so a failure before this point can run again
    await dropBackups(gamePath, voiceFiles).catch((error) => {
      console.warn('[Uninstall] Could not delete the restored backups:', error);
    });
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

// A file the running game keeps open stays: the record and every backup are kept, so closing the game and removing again finishes the job
async function deleteInstalledFiles(
  gamePath: string,
  files: readonly string[]
): Promise<void> {
  console.log(`[Installer] Deleting ${files.length} installed files...`);
  for (const relativePath of files) {
    await deleteFileAndCleanupDirs(path.join(gamePath, relativePath), gamePath);
  }
  // Only a file the delete step owns can block: a directory or a backup path in a foreign record never goes
  const left = files.filter((file) => {
    const target = path.join(gamePath, file);
    return (
      !target.includes(BACKUP_DIR_NAME) &&
      !target.includes(BACKUP_DIR_NAME_LEGACY) &&
      fs.lstatSync(target, { throwIfNoEntry: false })?.isFile() === true
    );
  });
  if (left.length > 0) {
    throw new Error(t('uninstall.filesInUse', { files: left.slice(0, 3).join(', ') }));
  }
}
