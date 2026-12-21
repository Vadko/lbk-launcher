import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { app, ipcMain } from 'electron';
import { autoUpdater, type UpdateCheckResult } from 'electron-updater';
import { getAppCacheDir } from 'electron-updater/out/AppAdapter';
import { checkForPortableUpdates, stopPortableUpdateCheck } from './portable-updater';
import { isPortable } from './utils/platform';
import { getMainWindow } from './window';

let updateCheckInterval: NodeJS.Timeout | null = null;

export function setupAutoUpdater(): void {
  if (isPortable()) {
    // Portable builds can't self-update; UI shows a "download new version" link instead.
    return;
  }

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    getMainWindow()?.webContents.send('update-available', info);
  });

  autoUpdater.on('update-downloaded', (info) => {
    getMainWindow()?.webContents.send('update-downloaded', info);
  });

  autoUpdater.on('download-progress', (progress) => {
    getMainWindow()?.webContents.send('update-progress', progress);
  });

  autoUpdater.on('error', (error) => {
    console.error('[AutoUpdater] Error:', error);
    getMainWindow()?.webContents.send('update-error', error);
  });

  ipcMain.handle('download-update', async () => {
    try {
      return await autoUpdater.downloadUpdate();
    } catch (error) {
      // Already reported to the renderer via the 'error' event above.
      console.error('[AutoUpdater] Download failed:', error);
      return null;
    }
  });
  ipcMain.handle('install-update', () => autoUpdater.quitAndInstall());
}

function handleUpdateError(error: unknown): void {
  console.error('[AutoUpdater] Check failed:', error);
}

// electron-updater keeps the installed download in pending/ for good; differential updates read only the copy one level up
async function removeInstalledUpdate(check: UpdateCheckResult | null): Promise<void> {
  if (check?.isUpdateAvailable !== false) {
    return;
  }
  const pending = join(getAppCacheDir(), `${app.getName()}-updater`, 'pending');
  await rm(pending, {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 1000,
  }).catch((error) => {
    console.warn('[AutoUpdater] Could not remove the installed update:', error);
  });
}

export function checkForUpdates(): void {
  if (isPortable()) {
    checkForPortableUpdates();
    return;
  }

  if (app.isPackaged) {
    // Only this first check may clean up: later ones could delete an update waiting for the quit
    setTimeout(
      () =>
        autoUpdater
          .checkForUpdates()
          .then(removeInstalledUpdate)
          .catch(handleUpdateError),
      3000
    );

    // Check every 30 minutes
    updateCheckInterval = setInterval(
      () => autoUpdater.checkForUpdates().catch(handleUpdateError),
      1800000
    );
  }
}

export function stopUpdateCheck(): void {
  if (isPortable()) {
    stopPortableUpdateCheck();
    return;
  }
  if (updateCheckInterval) {
    clearInterval(updateCheckInterval);
    updateCheckInterval = null;
  }
}
