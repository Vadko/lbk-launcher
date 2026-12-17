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
  endDownload,
  getPartialFilePath,
  getPausedDownloadState,
  startDownload,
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
// The saved state stays until the download completes, so a retry after a network failure keeps it too.
function pausedLink(gameId: string, archivePath: string): DownloadLink | null {
  const paused = getPausedDownloadState(gameId);
  if (!paused?.archivePath || paused.urlExpiresAt === undefined) {
    // Paused by an older launcher: the .part goes on with a new link, and the hash check catches another archive
    return null;
  }
  if (paused.archivePath !== archivePath) {
    // A newer version came out during the pause, and its bytes must not continue the old archive
    fs.rmSync(getPartialFilePath(paused.outputPath), { force: true });
    clearPausedDownloadState(gameId);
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

  const saved = type === 'text' ? pausedLink(game.id, archivePath) : null;
  if (!saved) {
    onStatus?.({ message: t('archiveDownload.fetchingUrl'), phase: 'download' });
  }
  const link =
    saved ??
    (await requestLink({
      gameId: game.id,
      archivePath,
      archiveType: type,
      isFirstSession,
    }));

  // Pause tracking is only relevant for the main text archive.
  const resumable =
    downloadContext && type === 'text'
      ? {
          gameId: game.id,
          archivePath,
          url: link.url,
          urlExpiresAt: link.expiresAt,
          outputPath: archiveFilePath,
          options: downloadContext.options,
          customGamePath: downloadContext.customGamePath,
        }
      : null;
  const controller = startDownload(game.id, resumable);
  try {
    await downloadFile(
      link.url,
      archiveFilePath,
      onDownloadProgress,
      onStatus,
      3,
      controller.signal
    );
  } finally {
    endDownload(game.id, controller);
  }
  if (type === 'text') {
    clearPausedDownloadState(game.id);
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
