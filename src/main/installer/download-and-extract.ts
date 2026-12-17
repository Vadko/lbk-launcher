import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { t } from '@/shared/i18n/i18n';
import type {
  DownloadProgress,
  Game,
  InstallationStatus,
  InstallOptions,
} from '../../shared/types';
import { getSignedDownloadUrl } from '../tracking';
import { extractArchive } from './archive';
import {
  clearPausedDownloadState,
  downloadFile,
  getPartialFilePath,
  getPausedDownloadState,
  setCurrentDownloadState,
  setDownloadAbortController,
} from './download';
import { RateLimitError } from './errors';
import { getAllFiles } from './files';
import { verifyFileHash } from './hash';

const unlink = promisify(fs.unlink);

type ArchiveType = 'text' | 'voice' | 'achievements';

interface DownloadContext {
  options: InstallOptions;
  customGamePath?: string;
}

interface DownloadAndExtractParams {
  game: Game;
  type: ArchiveType;
  archivePath: string | undefined | null;
  archiveHash: string | undefined | null;
  downloadDir: string;
  extractDir: string;
  isFirstSession?: boolean;
  onDownloadProgress?: (progress: DownloadProgress) => void;
  onStatus?: (status: InstallationStatus) => void;
  downloadContext?: DownloadContext;
}

interface DownloadLink {
  url: string;
  expiresAt: number;
}

const LINK_EXPIRY_MARGIN_MS = 5 * 60 * 1000;

// The server counts each link to a large archive against a daily limit, so a resumed install keeps the one it has.
function takePausedLink(gameId: string, archivePath: string): DownloadLink | null {
  const paused = getPausedDownloadState(gameId);
  if (!paused) {
    return null;
  }
  clearPausedDownloadState(gameId);
  if (paused.archivePath !== archivePath) {
    // A newer version came out during the pause, and its bytes must not continue the old archive
    fs.rmSync(getPartialFilePath(paused.outputPath), { force: true });
    return null;
  }
  return paused.urlExpiresAt - Date.now() > LINK_EXPIRY_MARGIN_MS
    ? { url: paused.url, expiresAt: paused.urlExpiresAt }
    : null;
}

async function requestLink(
  params: Parameters<typeof getSignedDownloadUrl>[0]
): Promise<DownloadLink> {
  const urlResult = await getSignedDownloadUrl(params);
  if (urlResult.success) {
    return {
      url: urlResult.downloadUrl,
      expiresAt: Date.now() + urlResult.expiresIn * 1000,
    };
  }
  if (urlResult.error === 'rate_limit_exceeded' && 'nextAvailableAt' in urlResult) {
    throw new RateLimitError(
      urlResult.nextAvailableAt,
      urlResult.downloadsToday,
      urlResult.maxAllowed
    );
  }
  throw new Error(t('archiveDownload.urlFailed', { error: urlResult.error }));
}

/**
 * Fetch a signed URL, download the archive, verify its hash, and extract it.
 * Returns the list of extracted files (relative to extractDir).
 */
export async function downloadAndExtractArchive(
  params: DownloadAndExtractParams
): Promise<string[]> {
  const {
    game,
    type,
    archivePath,
    archiveHash,
    downloadDir,
    extractDir,
    isFirstSession = false,
    onDownloadProgress,
    onStatus,
    downloadContext,
  } = params;

  if (!archivePath) {
    throw new Error(t('archiveDownload.archiveNotFound', { type }));
  }

  const archiveExt = path.extname(archivePath) || '.zip';
  const archiveFilePath = path.join(downloadDir, `${game.id}_${type}${archiveExt}`);

  onStatus?.({ message: t('archiveDownload.fetchingUrl'), phase: 'download' });
  const link =
    (type === 'text' && takePausedLink(game.id, archivePath)) ||
    (await requestLink({
      gameId: game.id,
      archivePath,
      archiveType: type,
      isFirstSession,
    }));

  const abortController = new AbortController();
  setDownloadAbortController(abortController);

  // Pause tracking is only relevant for the main text archive.
  if (downloadContext && type === 'text') {
    setCurrentDownloadState({
      gameId: game.id,
      archivePath,
      url: link.url,
      urlExpiresAt: link.expiresAt,
      outputPath: archiveFilePath,
      options: downloadContext.options,
      customGamePath: downloadContext.customGamePath,
    });
  }

  try {
    await downloadFile(
      link.url,
      archiveFilePath,
      onDownloadProgress,
      onStatus,
      3,
      abortController.signal
    );
  } finally {
    setDownloadAbortController(null);
    if (downloadContext && type === 'text') {
      setCurrentDownloadState(null);
    }
  }

  if (archiveHash) {
    onStatus?.({ message: t('archiveDownload.verifying'), phase: 'install' });
    const isValid = await verifyFileHash(archiveFilePath, archiveHash);
    if (!isValid) {
      if (fs.existsSync(archiveFilePath)) {
        await unlink(archiveFilePath);
      }
      throw new Error(t('archiveDownload.corrupted'));
    }
  }

  await extractArchive(archiveFilePath, extractDir, onStatus);

  return await getAllFiles(extractDir);
}
