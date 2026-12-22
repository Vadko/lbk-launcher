import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { app, dialog } from 'electron';
import { t } from '@/shared/i18n/i18n';
import type { SaveSnowmanImageResult } from '@/shared/snowman-types';
import { getMainWindow } from '../window';
import { createHandleOr, orFailure } from './handle-or';

const handleOr = createHandleOr('Snowman');

async function saveSnowmanImage(png: Uint8Array): Promise<SaveSnowmanImageResult> {
  const window = getMainWindow();
  const options: Electron.SaveDialogOptions = {
    title: t('snowman.saveDialogTitle'),
    defaultPath: path.join(app.getPath('pictures'), 'snowman.png'),
    filters: [{ name: 'PNG', extensions: ['png'] }],
  };
  const result = window
    ? await dialog.showSaveDialog(window, options)
    : await dialog.showSaveDialog(options);
  if (result.canceled || !result.filePath) {
    return { success: false, canceled: true };
  }
  await writeFile(result.filePath, png);
  return { success: true };
}

export function setupSnowmanHandlers(): void {
  handleOr('snowman:save-image', saveSnowmanImage, orFailure);
}
