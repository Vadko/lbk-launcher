import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { system32 } from '@/main/utils/host-exec';
import { t } from '@/shared/i18n/i18n';

const readdir = promisify(fs.readdir);
const unlink = promisify(fs.unlink);
const execPromise = promisify(exec);

export const BACKUP_SUFFIX = '_backup'; // Legacy format: file.upk -> file.upk_backup
const KURIN_BACKUP_SUFFIX = '.kbak'; // Format: file.upk -> file.upk.kbak
export const BACKUP_DIR_NAME_LEGACY = '.littlebit-backup'; // Legacy format: hidden directory in game folder
export const BACKUP_DIR_NAME = '.lbk-backup'; // New format: hidden directory in game folder

/**
 * Find the backup directory path, supporting both new and legacy formats.
 * If old format is found, attempts to rename it to the new format.
 * @param targetDir The target game installation directory.
 * @returns The path to the backup directory.
 */
export function findBackupDir(targetDir: string) {
  const oldDirPath = path.join(targetDir, BACKUP_DIR_NAME_LEGACY);
  const newDirPath = path.join(targetDir, BACKUP_DIR_NAME);

  if (fs.existsSync(oldDirPath)) {
    try {
      // Try to rename old format to new format
      fs.renameSync(oldDirPath, newDirPath);
      return newDirPath;
    } catch (error) {
      // If rename fails, return path to old format
      console.warn(
        '[Backup] Failed to rename old backup directory, using old path:',
        error
      );
      return oldDirPath;
    }
  }

  return newDirPath;
}

/**
 * Set hidden attribute on a folder (Windows only)
 */
async function setHiddenAttribute(dirPath: string): Promise<void> {
  if (process.platform !== 'win32') {
    return;
  }

  try {
    const attribPath = system32('attrib.exe');
    await execPromise(`"${attribPath}" +h "${dirPath}"`);
    console.log(`[Backup] Set hidden attribute on: ${dirPath}`);
  } catch (error) {
    console.warn(`[Backup] Failed to set hidden attribute:`, error);
  }
}

// Copies the originals the install will overwrite into the hidden .lbk-backup at the game root, once each
export async function backupOriginals(
  gamePath: string,
  files: readonly string[],
  ours: ReadonlySet<string>
): Promise<void> {
  try {
    const backupDir = findBackupDir(gamePath);
    let backedUpCount = 0;
    for (const file of files) {
      const target = path.join(gamePath, file);
      // A file an earlier install wrote is ours on disk, never the game's original
      if (
        ours.has(path.normalize(file)) ||
        !fs.existsSync(target) ||
        hasBackupOf(gamePath, file, backupDir)
      ) {
        continue;
      }
      if (!fs.existsSync(backupDir)) {
        await fs.promises.mkdir(backupDir, { recursive: true });
        await setHiddenAttribute(backupDir);
      }
      const backup = path.join(backupDir, file);
      await fs.promises.mkdir(path.dirname(backup), { recursive: true });
      await fs.promises.copyFile(target, backup);
      console.log(`[Backup] Backed up: ${file}`);
      backedUpCount++;
    }
    if (backedUpCount > 0) {
      console.log(
        `[Backup] Backup completed: ${backedUpCount} files backed up to ${backupDir}`
      );
    }
  } catch (error) {
    console.error('[Backup] Error creating backup:', error);
    throw new Error(
      t('installBackup.backupFailed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}

/**
 * Restore files from backup (legacy format - .lbk-backup directory)
 */
export async function restoreBackupLegacy(
  backupDir: string,
  targetDir: string
): Promise<void> {
  try {
    if (!fs.existsSync(backupDir)) {
      console.log(`[Restore] Backup directory does not exist: ${backupDir}`);
      return;
    }

    const entries = await readdir(backupDir, { withFileTypes: true });
    let restoredCount = 0;

    for (const entry of entries) {
      const backupPath = path.join(backupDir, entry.name);
      const targetPath = path.join(targetDir, entry.name);

      if (entry.isDirectory()) {
        // Recursively restore subdirectory
        await restoreBackupLegacy(backupPath, targetPath);
      } else {
        // Check if backup file still exists before restoring
        if (!fs.existsSync(backupPath)) {
          console.warn(`[Restore] Backup file missing, skipping: ${entry.name}`);
          continue;
        }

        // Ensure target directory exists
        const targetDirPath = path.dirname(targetPath);
        if (!fs.existsSync(targetDirPath)) {
          await fs.promises.mkdir(targetDirPath, { recursive: true });
        }

        // Restore file
        await fs.promises.copyFile(backupPath, targetPath);
        console.log(`[Restore] Restored (legacy): ${entry.name}`);
        restoredCount++;
      }
    }

    if (restoredCount > 0) {
      console.log(`[Restore] Legacy restore completed: ${restoredCount} files`);
    }
  } catch (error) {
    console.error('[Restore] Error restoring backup:', error);
    throw new Error(
      t('installBackup.restoreFailed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}

// Deepest first; rmdir refuses a dir that still holds anything.
async function removeEmptyDirs(dir: string): Promise<void> {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.isDirectory()) {
      await removeEmptyDirs(path.join(dir, entry.name));
    }
  }
  await fs.promises.rmdir(dir).catch(() => undefined);
}

export function hasBackupOf(
  gamePath: string,
  relativePath: string,
  backupDir = findBackupDir(gamePath)
): boolean {
  const target = path.join(gamePath, relativePath);
  return [
    path.join(backupDir, relativePath),
    target + BACKUP_SUFFIX,
    target + KURIN_BACKUP_SUFFIX,
  ].some((backup) => fs.existsSync(backup));
}

// Older launchers kept the original beside the file as <file>_backup, Kurin as <file>.kbak
async function restoreSidecars(targetDir: string, relativePath: string): Promise<number> {
  const targetPath = path.join(targetDir, relativePath);
  let restored = 0;
  for (const [suffix, label] of [
    [BACKUP_SUFFIX, 'legacy format'],
    [KURIN_BACKUP_SUFFIX, 'kurin format'],
  ]) {
    const backupPath = targetPath + suffix;
    if (fs.existsSync(backupPath)) {
      await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.promises.copyFile(backupPath, targetPath);
      await unlink(backupPath);
      console.log(`[Restore] Restored: ${relativePath} (${label})`);
      restored++;
    }
  }
  return restored;
}

export async function restoreSidecarBackups(
  targetDir: string,
  installedFiles: readonly string[]
): Promise<void> {
  for (const relativePath of installedFiles) {
    await restoreSidecars(targetDir, relativePath);
  }
}

/**
 * Restore files from backup with backward compatibility
 * Priority: 1) .littlebit-backup/ directory (new format)
 *           2) file_backup suffix (legacy in-place format)
 */
export async function restoreBackupNew(
  targetDir: string,
  installedFiles: readonly string[]
): Promise<void> {
  try {
    let restoredCount = 0;
    const backupDir = findBackupDir(targetDir);
    const hasBackupDir = fs.existsSync(backupDir);

    for (const relativePath of installedFiles) {
      const targetPath = path.join(targetDir, relativePath);

      // Try new format first (.littlebit-backup/ directory)
      if (hasBackupDir) {
        const newBackupPath = path.join(backupDir, relativePath);
        if (fs.existsSync(newBackupPath)) {
          // Ensure target directory exists (it may have been deleted during file cleanup)
          const targetDir = path.dirname(targetPath);
          if (!fs.existsSync(targetDir)) {
            await fs.promises.mkdir(targetDir, { recursive: true });
          }
          // Restore the original file from backup directory
          await fs.promises.copyFile(newBackupPath, targetPath);
          // Delete the backup file
          await unlink(newBackupPath);
          console.log(`[Restore] Restored: ${relativePath} (from backup dir)`);
          restoredCount++;
          continue;
        }
      }

      restoredCount += await restoreSidecars(targetDir, relativePath);
    }

    if (hasBackupDir) {
      await removeEmptyDirs(backupDir);
    }

    if (restoredCount > 0) {
      console.log(`[Restore] Restore completed: ${restoredCount} files restored`);
    }
  } catch (error) {
    console.error('[Restore] Error restoring backup:', error);
    throw new Error(
      t('installBackup.restoreFailed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    );
  }
}

/**
 * Clean up empty directories recursively
 * Skips backup directory to preserve backup structure
 */
export async function cleanupEmptyDirectories(
  dir: string,
  rootDir: string
): Promise<void> {
  try {
    if (!fs.existsSync(dir)) {
      return;
    }

    // Never clean up inside backup directory
    if (
      dir.includes(BACKUP_DIR_NAME) ||
      path.basename(dir) === BACKUP_DIR_NAME ||
      dir.includes(BACKUP_DIR_NAME_LEGACY) ||
      path.basename(dir) === BACKUP_DIR_NAME_LEGACY
    ) {
      return;
    }

    const entries = await readdir(dir, { withFileTypes: true });

    // Recursively clean subdirectories first (skip backup dir)
    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        entry.name !== BACKUP_DIR_NAME &&
        entry.name !== BACKUP_DIR_NAME_LEGACY
      ) {
        const subDir = path.join(dir, entry.name);
        await cleanupEmptyDirectories(subDir, rootDir);
      }
    }

    // Check if directory is now empty (ignore backup dir when counting)
    const remainingEntries = await readdir(dir);
    const nonBackupEntries = remainingEntries.filter(
      (e) => e !== BACKUP_DIR_NAME && e !== BACKUP_DIR_NAME_LEGACY
    );
    if (nonBackupEntries.length === 0 && dir !== rootDir) {
      // Don't delete if only backup dir remains
      if (remainingEntries.length > 0) {
        return;
      }
      await fs.promises.rmdir(dir);
      console.log(`[Cleanup] Deleted empty directory: ${path.relative(rootDir, dir)}`);
    }
  } catch (error) {
    console.warn(`[Cleanup] Failed to cleanup directory ${dir}:`, error);
  }
}
