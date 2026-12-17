import { G } from '@mobily/ts-belt';
import { app } from 'electron';
import fs from 'fs';
import got, { HTTPError } from 'got';
import path from 'path';
import { setTimeout as sleep } from 'timers/promises';
import { promisify } from 'util';
import { z } from 'zod';
import { t } from '@/shared/i18n/i18n';
import type {
  DownloadProgress,
  InstallationStatus,
  InstallOptions,
  PausedDownloadState,
} from '../../shared/types';
import { readJsonFile } from '../utils/json-file';
import { classifyDownloadError } from './download-error';
import { CancelledByPlayerError, NetworkError, PausedSignal } from './errors';

const unlink = promisify(fs.unlink);

// A pause unwinds the download as PausedSignal, any other abort as the player's cancel (the classifier tells a lost network apart)
function abortError(signal: AbortSignal | undefined): Error {
  return signal?.reason === 'PAUSED' ? new PausedSignal() : new CancelledByPlayerError();
}

/**
 * Get file size via HEAD request
 * Returns 0 if size cannot be determined
 */
async function getFileSizeViaHead(url: string): Promise<number> {
  try {
    const response = await got.head(url, {
      followRedirect: true,
      headers: {
        'Accept-Encoding': 'identity',
      },
      timeout: {
        lookup: 5000,
        connect: 5000,
        secureConnect: 5000,
        response: 10000,
      },
    });

    const contentLength = response.headers['content-length'];
    if (contentLength) {
      return parseInt(contentLength, 10);
    }

    return 0;
  } catch (error) {
    console.warn(
      '[Downloader] HEAD request failed:',
      error instanceof HTTPError ? `HTTP ${error.response.statusCode}` : error
    );
    return 0;
  }
}

// The text archive's download carries what a pause saves; the other archives can only be cancelled
interface ActiveDownload {
  controller: AbortController;
  resumable: Omit<PausedDownloadState, 'pausedAt'> | null;
}

// Per game, so a pause, a cancel or a lost network reaches only that game's install
const activeDownloads = new Map<string, ActiveDownload>();

export function abortDownload(
  gameId: string,
  reason: string = t('download.cancelled')
): void {
  const active = activeDownloads.get(gameId);
  if (active) {
    console.log(`[Installer] Aborting the download of ${gameId}:`, reason);
    active.controller.abort(reason);
    activeDownloads.delete(gameId);
  }
}

export function startDownload(
  gameId: string,
  resumable: ActiveDownload['resumable']
): AbortController {
  const controller = new AbortController();
  activeDownloads.set(gameId, { controller, resumable });
  return controller;
}

export function endDownload(gameId: string, controller: AbortController): void {
  if (activeDownloads.get(gameId)?.controller === controller) {
    activeDownloads.delete(gameId);
  }
}

/**
 * Get paused downloads directory
 */
function getPausedDownloadsDir(): string {
  const dir = path.join(app.getPath('userData'), 'paused-downloads');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/**
 * Save paused download state to disk
 */
function savePausedDownloadState(state: PausedDownloadState): void {
  const filePath = path.join(getPausedDownloadsDir(), `${state.gameId}.json`);
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
  console.log(`[Downloader] Saved paused download state for ${state.gameId}`);
}

// States paused by launchers before 2.27 have no archivePath and no urlExpiresAt
const pausedDownloadSchema = z.object({
  gameId: z.string(),
  archivePath: z.string().optional(),
  url: z.string(),
  urlExpiresAt: z.number().optional(),
  outputPath: z.string(),
  pausedAt: z.string(),
  options: z.custom<InstallOptions>(G.isObject),
  customGamePath: z.string().optional(),
});

export function getPausedDownloadState(gameId: string): PausedDownloadState | null {
  return readJsonFile(
    path.join(getPausedDownloadsDir(), `${gameId}.json`),
    pausedDownloadSchema
  );
}

/**
 * Clear paused download state from disk
 */
export function clearPausedDownloadState(gameId: string): void {
  const filePath = path.join(getPausedDownloadsDir(), `${gameId}.json`);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`[Downloader] Cleared paused download state for ${gameId}`);
    } catch (error) {
      console.error(
        `[Downloader] Failed to clear paused download state for ${gameId}:`,
        error
      );
    }
  }
}

export function pauseDownload(gameId: string): PausedDownloadState | null {
  const active = activeDownloads.get(gameId);
  if (!active?.resumable) {
    console.log(`[Downloader] No download of ${gameId} to pause`);
    return null;
  }

  const state: PausedDownloadState = {
    ...active.resumable,
    pausedAt: new Date().toISOString(),
  };
  savePausedDownloadState(state);

  console.log('[Downloader] Pausing download...');
  active.controller.abort('PAUSED');
  activeDownloads.delete(gameId);
  return state;
}

/**
 * Get partial file path
 */
export function getPartialFilePath(outputPath: string): string {
  return `${outputPath}.part`;
}

/**
 * Remove partial download file, ignoring errors
 */
async function cleanupPartialFile(partialPath: string): Promise<void> {
  if (fs.existsSync(partialPath)) {
    try {
      await unlink(partialPath);
      console.log('[Downloader] Cleaned up partial download file');
    } catch (error) {
      console.warn('[Downloader] Failed to clean up partial download:', error);
    }
  }
}

/**
 * Download file from URL with progress tracking and retry logic
 * Uses .part files for partial downloads to support pause/resume
 */
// Signed download URLs carry an access token in the query, and logs can be sent with feedback.
function withoutQuery(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return '[invalid url]';
  }
}

export async function downloadFile(
  url: string,
  outputPath: string,
  onProgress?: (progress: DownloadProgress) => void,
  onStatus?: (status: InstallationStatus) => void,
  maxRetries = 3,
  signal?: AbortSignal
): Promise<void> {
  let lastError: Error | null = null;
  const partialPath = getPartialFilePath(outputPath);

  // Get file size via HEAD request (before download starts)
  const expectedTotalBytes = await getFileSizeViaHead(url);
  console.log(`[Downloader] Expected total bytes from HEAD: ${expectedTotalBytes}`);

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    // Read every attempt: a failed one has appended to the file
    const currentStartByte = fs.existsSync(partialPath)
      ? fs.statSync(partialPath).size
      : 0;
    try {
      if (attempt > 1) {
        console.log(`[Downloader] Retry attempt ${attempt}/${maxRetries}`);
        onStatus?.({
          message: t('download.retryAttempt', { attempt, maxRetries }),
          tone: 'retry',
          phase: 'download',
        });
        await sleep(Math.min(1000 * 2 ** (attempt - 1), 10000));
      } else if (currentStartByte > 0) {
        onStatus?.({ message: t('download.resuming'), phase: 'download' });
      } else {
        onStatus?.({ message: t('download.downloading'), phase: 'download' });
      }

      // Check if cancelled/network lost before starting attempt
      if (signal?.aborted) {
        if (signal.reason === 'NETWORK_LOST') {
          lastError = new NetworkError(t('download.connectionLost'), true);
          break;
        }
        throw abortError(signal);
      }

      await downloadFileAttempt(
        url,
        partialPath,
        onProgress,
        onStatus,
        signal,
        currentStartByte,
        expectedTotalBytes
      );

      // Download complete - rename .part to final file
      if (fs.existsSync(outputPath)) {
        await unlink(outputPath);
      }
      fs.renameSync(partialPath, outputPath);
      console.log(`[Downloader] Renamed ${partialPath} to ${outputPath}`);

      return; // Success
    } catch (error) {
      // A pause is no failed attempt: it leaves the .part as it is
      if (error instanceof PausedSignal) {
        throw error;
      }
      lastError = error instanceof Error ? error : new Error('Unknown error');
      // The outcome is reported once, by the installer; a failed attempt is only context
      console.warn(
        `[Downloader] Attempt ${attempt}/${maxRetries} failed:`,
        lastError.message
      );

      // Show user that error occurred
      if (error instanceof NetworkError && attempt < maxRetries) {
        onStatus?.({
          message: t('download.networkRetry', {
            attempt: attempt + 1,
            maxRetries,
          }),
          tone: 'retry',
          phase: 'download',
        });
        // Don't clean up partial file on network error - we can resume
      }

      // Network lost abort — stop immediately, preserve .part for retry
      if (error instanceof NetworkError && signal?.reason === 'NETWORK_LOST') {
        lastError = error;
        break;
      }

      // Don't retry on certain errors
      if (error instanceof Error) {
        const message = error.message.toLowerCase();
        if (
          message.includes('404') ||
          message.includes('not found') ||
          message.includes('forbidden')
        ) {
          await cleanupPartialFile(partialPath);
          throw error;
        }
        if (signal?.aborted) {
          if (signal.reason !== 'PAUSED') {
            await cleanupPartialFile(partialPath);
          }
          throw error;
        }
      }
    }
  }

  // All retries failed
  // If it's a network error — preserve .part file for retry
  if (lastError instanceof NetworkError) {
    const partialSize = fs.existsSync(partialPath) ? fs.statSync(partialPath).size : 0;
    console.log(
      `[Downloader] Network error after ${maxRetries} retries. Preserving .part file (${partialSize} bytes) for retry.`
    );
    throw lastError;
  }

  // Non-network error — clean up partial file
  await cleanupPartialFile(partialPath);

  throw new Error(
    t('download.failedAfterRetries', {
      maxRetries,
      error: lastError?.message || t('common.unknownError'),
    })
  );
}

/**
 * Single download attempt with Range header support for resume
 */
async function downloadFileAttempt(
  url: string,
  outputPath: string,
  onProgress?: (progress: DownloadProgress) => void,
  onStatus?: (status: InstallationStatus) => void,
  signal?: AbortSignal,
  startByte = 0,
  expectedTotalBytes = 0
): Promise<void> {
  console.log(
    `[Downloader] Starting download: ${withoutQuery(url)}${startByte > 0 ? ` (resuming from byte ${startByte})` : ''}`
  );

  const startTime = Date.now();
  let lastUpdateTime = Date.now();
  let serverSupportsRange = true;
  // Use expectedTotalBytes from HEAD request as the source of truth
  let actualTotalBytes = expectedTotalBytes;

  try {
    // Add Range header if resuming
    const headers: Record<string, string> = {};
    if (startByte > 0) {
      headers['Range'] = `bytes=${startByte}-`;
    }

    const downloadStream = got.stream(url, {
      followRedirect: true,
      headers,
      timeout: {
        lookup: 10000,
        connect: 10000,
        secureConnect: 10000,
        response: 30000,
      },
    });

    // got emits 'response' for a successful answer only; an HTTP error arrives as 'error'
    downloadStream.on('response', (response) => {
      if (startByte > 0 && response.statusCode === 200) {
        console.warn(
          '[Downloader] Server does not support range requests, restarting from beginning'
        );
        serverSupportsRange = false;
        onStatus?.({
          message: t('download.rangeUnsupported'),
          phase: 'download',
        });
      }

      // Try to get size from Content-Range (for resumed downloads)
      const contentRange = response.headers['content-range'];
      if (contentRange) {
        const match = contentRange.match(/bytes \d+-\d+\/(\d+)/);
        if (match) {
          actualTotalBytes = parseInt(match[1], 10);
          console.log(
            '[Downloader] Got total size from Content-Range:',
            actualTotalBytes
          );
        }
      }
    });

    // If already cancelled - stop immediately
    if (signal?.aborted) {
      downloadStream.destroy();
      throw abortError(signal);
    }

    downloadStream.on('downloadProgress', (progress) => {
      const { transferred } = progress;

      // Throttle updates to every 500ms
      const now = Date.now();
      if (now - lastUpdateTime < 500) {
        return;
      }
      lastUpdateTime = now;

      // Calculate actual progress considering already downloaded bytes
      const actualTransferred = serverSupportsRange
        ? startByte + transferred
        : transferred;
      const actualTotal = actualTotalBytes;
      const actualPercent = actualTotal > 0 ? actualTransferred / actualTotal : 0;

      if (onProgress && actualTotal) {
        const elapsedTime = (now - startTime) / 1000; // in seconds
        const bytesPerSecond = elapsedTime > 0 ? transferred / elapsedTime : 0;
        const remainingBytes = actualTotal - actualTransferred;
        const timeRemaining = bytesPerSecond > 0 ? remainingBytes / bytesPerSecond : 0;

        onProgress({
          percent: actualPercent * 100,
          downloadedBytes: actualTransferred,
          totalBytes: actualTotal,
          bytesPerSecond,
          timeRemaining,
        });
      }
    });

    await new Promise<void>((resolve, reject) => {
      const fail = (error: Error) => {
        signal?.removeEventListener('abort', onAbort);
        downloadStream.destroy();
        reject(error);
      };
      const onAbort = () => fail(abortError(signal));
      signal?.addEventListener('abort', onAbort);

      // Opened on the response: a server that ignores Range sends the whole file, which must not follow the bytes on disk
      downloadStream.on('response', () => {
        const file = fs.createWriteStream(outputPath, {
          flags: startByte > 0 && serverSupportsRange ? 'a' : 'w',
        });
        const closeFile = () => file.close();
        signal?.addEventListener('abort', closeFile, { once: true });
        downloadStream.once('error', closeFile);
        file.on('error', fail);
        file.on('finish', () => {
          signal?.removeEventListener('abort', onAbort);
          signal?.removeEventListener('abort', closeFile);
          resolve();
        });
        downloadStream.pipe(file);
      });
      downloadStream.on('error', fail);
    });

    console.log(`[Downloader] Download completed: ${outputPath}`);
  } catch (error) {
    if (error instanceof PausedSignal) {
      throw error;
    }
    console.warn(
      `[Downloader] Download error:`,
      error instanceof HTTPError ? `HTTP ${error.response.statusCode}` : error
    );

    const classified = classifyDownloadError(error, signal);
    if (classified.status) {
      onStatus?.(classified.status);
    }
    throw classified.error;
  }
}
