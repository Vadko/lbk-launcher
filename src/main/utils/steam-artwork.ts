/**
 * Install the translator's Ukrainian cover art into the user's Steam library.
 *
 * Artwork slots in `userdata/{userId}/config/grid/`, mapped empirically against
 * build 1785799196 (the client doesn't export the enum):
 *
 *   0 → `{appId}p`     ← thumbnail_path, the 600x900 vertical capsule
 *   1 → `{appId}_hero` ← banner_path   2 → `{appId}_logo` ← logo_path
 *   3 → `{appId}`      ← capsule_path, landscape 616x353 despite the name
 *
 * Steam probes a hardcoded `["jpg","png"]`, so WebP is stored but
 * never rendered — ours are transcoded, and a pre-existing `.jpg` is moved
 * aside rather than copied, or it would beat the `.png` we write.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { app } from 'electron';
import got from 'got';
import pTimeout from 'p-timeout';
import { getSteamGridPath } from '@/main/game-detector/steam';
import { writeFileAtomic } from '@/main/utils/atomic-write';
import { sha256, sha256FileSync } from '@/main/utils/hash';
import { getSteamBridge, type SteamBridge } from '@/main/utils/steam-bridge';
import { jsLiteral } from '@/main/utils/steam-cef';
import { getMainWindow } from '@/main/window';
import { errnoCode } from '@/shared/errors';

const DOWNLOAD_TIMEOUT_MS = 15_000;
const DOWNLOAD_RETRY_LIMIT = 1;
/** Chromium can wedge (renderer reload, crash); never block the install on it. */
const TRANSCODE_TIMEOUT_MS = 15_000;

/** Extensions Steam actually probes for. Anything else has to be transcoded. */
type SteamImageExtension = 'jpg' | 'png';
const STEAM_EXTENSIONS: SteamImageExtension[] = ['jpg', 'png'];

/** The three slots we have artwork for. `header` has no filename suffix. */
export const ARTWORK_SLOTS = [
  { key: 'portrait', assetType: 0, suffix: 'p' },
  { key: 'hero', assetType: 1, suffix: '_hero' },
  { key: 'logo', assetType: 2, suffix: '_logo' },
  { key: 'header', assetType: 3, suffix: '' },
] as const;

const [PORTRAIT_SLOT, HERO_SLOT, LOGO_SLOT, HEADER_SLOT] = ARTWORK_SLOTS;

type ArtworkSlot = (typeof ARTWORK_SLOTS)[number];
type ArtworkSlotKey = ArtworkSlot['key'];

interface SteamArtworkParams {
  appId: number;
  capsulePath: string | null;
  thumbnailPath: string | null;
  bannerPath: string | null;
  logoPath: string | null;
  updatedAt?: string | null;
}

export type ApplyMode =
  | 'noop' // no sources, or nothing could be prepared
  | 'cef' // pushed live through the Steam bridge (CDP or plugin)
  | 'file'; // written to grid/, visible after Steam restarts

interface SteamArtworkResult {
  mode: ApplyMode;
  installed: ArtworkSlotKey[];
  reason?: string;
}

interface ArtworkRecordEntry {
  name: string;
  hash: string;
  assetType: number;
}

interface ArtworkRecord {
  written: ArtworkRecordEntry[];
  backups: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Bookkeeping
// ---------------------------------------------------------------------------

function getArtworkStateDir(): string {
  return path.join(app.getPath('userData'), 'steam-artwork');
}

/** Which Steam's grid to write: the native one (live through the bridge too) or a Steam in a Wine prefix (files only). */
export interface ArtworkTarget {
  gridDir: string | null;
  // Records and backups of the user's own art; one per Steam, so two copies of a game never share them
  stateDir: string;
  live: boolean;
}

function nativeArtworkTarget(): ArtworkTarget {
  return { gridDir: getSteamGridPath(), stateDir: getArtworkStateDir(), live: true };
}

export function prefixArtworkTarget(
  prefix: string,
  gridDir: string | null
): ArtworkTarget {
  return {
    gridDir,
    stateDir: path.join(getArtworkStateDir(), 'wine', sha256(prefix).slice(0, 16)),
    live: false,
  };
}

function getRecordPath(target: ArtworkTarget, appId: number): string {
  return path.join(target.stateDir, `${appId}.json`);
}

function readRecord(target: ArtworkTarget, appId: number): ArtworkRecord | null {
  try {
    const raw = fs.readFileSync(getRecordPath(target, appId), 'utf8');
    const parsed = JSON.parse(raw) as Partial<ArtworkRecord>;
    const written = Array.isArray(parsed.written)
      ? parsed.written.filter(
          (entry): entry is ArtworkRecordEntry =>
            typeof entry?.name === 'string' &&
            typeof entry?.hash === 'string' &&
            typeof entry?.assetType === 'number'
        )
      : [];
    return { written, backups: parsed.backups ?? {} };
  } catch {
    return null;
  }
}

// Anything to revert counts: a run whose every slot failed may still have moved the user's own files aside.
export function hasSteamArtwork(
  appId: number,
  target: ArtworkTarget = nativeArtworkTarget()
): boolean {
  const record = readRecord(target, appId);
  return (
    !!record && (record.written.length > 0 || Object.keys(record.backups).length > 0)
  );
}

function writeRecord(target: ArtworkTarget, appId: number, record: ArtworkRecord): void {
  try {
    fs.mkdirSync(target.stateDir, { recursive: true });
    fs.writeFileSync(
      getRecordPath(target, appId),
      JSON.stringify(record, null, 2),
      'utf8'
    );
  } catch (error) {
    console.warn(`[SteamArtwork] Failed to persist record for ${appId}:`, error);
  }
}

function deleteRecord(target: ArtworkTarget, appId: number): void {
  try {
    fs.unlinkSync(getRecordPath(target, appId));
  } catch {
    // Never existed, or already gone — either way the desired end state.
  }
}

/** True when the file on disk is still byte-for-byte what we put there. */
function isStillOurs(gridDir: string, entry: ArtworkRecordEntry): boolean {
  return sha256FileSync(path.join(gridDir, entry.name)) === entry.hash;
}

// ---------------------------------------------------------------------------
// Fetching and decoding
// ---------------------------------------------------------------------------

/**
 * Main-process twin of the renderer's `getImageUrl` (`src/lib/api.ts`). The
 * `?v=` cache-buster matters here too — artwork is replaced in place upstream.
 */
function buildStorageUrl(imagePath: string, updatedAt?: string | null): string | null {
  let url: string;
  if (imagePath.startsWith('http')) {
    url = imagePath;
  } else {
    const base = import.meta.env.VITE_STORAGE_IMAGES_URL;
    if (!base) {
      return null;
    }
    url = `${base}/${imagePath.startsWith('/') ? imagePath.slice(1) : imagePath}`;
  }

  if (!updatedAt) {
    return url;
  }
  const stamp = new Date(updatedAt).getTime();
  if (Number.isNaN(stamp)) {
    return url;
  }
  return `${url}${url.includes('?') ? '&' : '?'}v=${stamp}`;
}

/** Sniff the real format instead of trusting the file extension in the path. */
function detectImageFormat(bytes: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  if (bytes.length >= 8 && bytes.readUInt32BE(0) === 0x89504e47) {
    return 'png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }
  return null;
}

/**
 * Transcode to PNG by borrowing the renderer's Chromium — `nativeImage` returns
 * an empty image for WebP. Bytes go in as a `data:` URL (same-origin, so the
 * canvas stays untainted no matter what CORS headers the storage host sends).
 */
async function transcodeToPng(
  bytes: Buffer,
  sourceFormat: string
): Promise<Buffer | null> {
  const window = getMainWindow();
  if (!window || window.webContents.isDestroyed()) {
    return null;
  }

  const dataUrl = `data:image/${sourceFormat};base64,${bytes.toString('base64')}`;
  const script = `(async () => {
    const img = new Image();
    img.src = ${jsLiteral(dataUrl)};
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) { return null; }
    ctx.drawImage(img, 0, 0);
    const url = canvas.toDataURL('image/png');
    return url.slice(url.indexOf(',') + 1);
  })()`;

  try {
    // `executeJavaScript` never settles if the renderer dies mid-call, and the
    // check above only covers the state before it.
    const base64: unknown = await pTimeout(
      window.webContents.executeJavaScript(script, true),
      {
        milliseconds: TRANSCODE_TIMEOUT_MS,
        message: `PNG transcode timed out after ${TRANSCODE_TIMEOUT_MS}ms`,
      }
    );
    return typeof base64 === 'string' && base64.length > 0
      ? Buffer.from(base64, 'base64')
      : null;
  } catch (error) {
    console.warn('[SteamArtwork] PNG transcode failed:', error);
    return null;
  }
}

interface PreparedAsset {
  slot: ArtworkSlot;
  bytes: Buffer;
  extension: SteamImageExtension;
}

/** Download one asset and get it into a format Steam will actually display. */
async function prepareAsset(
  slot: ArtworkSlot,
  imagePath: string,
  updatedAt?: string | null
): Promise<PreparedAsset | null> {
  const url = buildStorageUrl(imagePath, updatedAt);
  if (!url) {
    return null;
  }

  let bytes: Buffer;
  try {
    const data = await got(url, {
      timeout: { request: DOWNLOAD_TIMEOUT_MS },
      retry: { limit: DOWNLOAD_RETRY_LIMIT },
    }).buffer();
    bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  } catch (error) {
    console.warn(`[SteamArtwork] Failed to download ${slot.key} from ${url}:`, error);
    return null;
  }

  const format = detectImageFormat(bytes);
  if (format === 'png' || format === 'jpg') {
    return { slot, bytes, extension: format };
  }

  // WebP (the common case) and anything unrecognised go through Chromium.
  const png = await transcodeToPng(bytes, format ?? 'webp');
  if (!png) {
    console.warn(
      `[SteamArtwork] Could not transcode ${slot.key} (${format ?? 'unknown'})`
    );
    return null;
  }
  return { slot, bytes: png, extension: 'png' };
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------

/** Every filename Steam might read for one slot, whoever wrote it. */
function gridFileNamesForSlot(appId: number, slot: ArtworkSlot): string[] {
  return STEAM_EXTENSIONS.map((extension) => `${appId}${slot.suffix}.${extension}`);
}

/**
 * Clear one slot so our image is the only candidate Steam can find. Files whose
 * hash we recorded are our own leftovers and just get deleted; anything else is
 * the user's and is moved (not copied — a leftover `.jpg` beats our `.png`).
 */
function displaceExistingArtwork(
  gridDir: string,
  backupDir: string,
  appId: number,
  slot: ArtworkSlot,
  ours: Map<string, ArtworkRecordEntry>,
  backups: Record<string, string>
): void {
  for (const fileName of gridFileNamesForSlot(appId, slot)) {
    const fullPath = path.join(gridDir, fileName);
    if (!fs.existsSync(fullPath)) {
      continue;
    }

    const prior = ours.get(fileName);
    if (prior && sha256FileSync(fullPath) === prior.hash) {
      try {
        fs.unlinkSync(fullPath);
      } catch (error) {
        console.warn(`[SteamArtwork] Failed to clear our old ${fileName}:`, error);
      }
      continue;
    }

    try {
      fs.mkdirSync(backupDir, { recursive: true });
      const backupName = `${appId}${slot.suffix}.user.${path.extname(fileName).slice(1)}`;
      // Overwrites any earlier backup on purpose — the newest is what they'd want back.
      fs.copyFileSync(fullPath, path.join(backupDir, backupName));
      fs.unlinkSync(fullPath);
      backups[fileName] = backupName;
      console.log(`[SteamArtwork] Backed up user artwork ${fileName}`);
    } catch (error) {
      console.warn(`[SteamArtwork] Failed to back up ${fileName}:`, error);
    }
  }
}

function artworkFileName(appId: number, suffix: string, extension: string): string {
  return `${appId}${suffix}.${extension}`;
}

interface ArtworkSlotWrite {
  appId: number;
  assetType: number;
  suffix: string;
  extension: string;
  bytes: Buffer;
  gridDir: string | null;
  bridge: SteamBridge | null;
  label: string;
}

export async function applyArtworkSlot(
  write: ArtworkSlotWrite
): Promise<'cef' | 'file' | null> {
  if (write.bridge) {
    try {
      await write.bridge.invoke('setArtwork', {
        appId: write.appId,
        base64: write.bytes.toString('base64'),
        ext: write.extension,
        assetType: write.assetType,
      });
      return 'cef';
    } catch (error) {
      console.warn(
        `[SteamArtwork] Bridge apply failed for ${write.label}, writing file instead:`,
        error
      );
    }
  }

  if (!write.gridDir) {
    return null;
  }
  try {
    fs.mkdirSync(write.gridDir, { recursive: true });
    // Steam must never read a half-written image.
    writeFileAtomic(
      path.join(
        write.gridDir,
        artworkFileName(write.appId, write.suffix, write.extension)
      ),
      write.bytes
    );
    return 'file';
  } catch (error) {
    console.warn(`[SteamArtwork] Failed to apply ${write.label}:`, error);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Install header / hero / logo / vertical capsule. Best-effort: a slot that fails
 * to download or decode is skipped, and the rest still land.
 */
export async function applySteamArtwork(
  params: SteamArtworkParams,
  target: ArtworkTarget = nativeArtworkTarget()
): Promise<SteamArtworkResult> {
  const sources: Array<[ArtworkSlot, string | null]> = [
    [HEADER_SLOT, params.capsulePath],
    [HERO_SLOT, params.bannerPath],
    [LOGO_SLOT, params.logoPath],
    [PORTRAIT_SLOT, params.thumbnailPath],
  ];
  const available = sources.filter((entry): entry is [ArtworkSlot, string] =>
    Boolean(entry[1])
  );
  if (available.length === 0) {
    return { mode: 'noop', installed: [], reason: 'No artwork for this game' };
  }

  const { gridDir } = target;
  if (!gridDir) {
    return { mode: 'noop', installed: [], reason: 'Steam user folder not found' };
  }

  const prepared = (
    await Promise.all(
      available.map(([slot, imagePath]) =>
        prepareAsset(slot, imagePath, params.updatedAt)
      )
    )
  ).filter((asset): asset is PreparedAsset => asset !== null);

  if (prepared.length === 0) {
    return { mode: 'noop', installed: [], reason: 'No artwork could be prepared' };
  }

  const previous = readRecord(target, params.appId);
  const priorByName = new Map(
    (previous?.written ?? []).map((entry) => [entry.name, entry])
  );
  const backups: Record<string, string> = { ...(previous?.backups ?? {}) };

  for (const asset of prepared) {
    displaceExistingArtwork(
      gridDir,
      target.stateDir,
      params.appId,
      asset.slot,
      priorByName,
      backups
    );
  }

  // Files from an earlier install whose slot failed this time are still ours —
  // carry them over, or uninstall could never remove them.
  const refreshedTypes = new Set<number>(prepared.map((asset) => asset.slot.assetType));
  const written: ArtworkRecordEntry[] = (previous?.written ?? []).filter(
    (entry) => !refreshedTypes.has(entry.assetType) && isStillOurs(gridDir, entry)
  );

  const bridge = target.live ? await getSteamBridge() : null;
  const installed: ArtworkSlotKey[] = [];
  let anyViaFile = false;

  for (const asset of prepared) {
    const mode = await applyArtworkSlot({
      appId: params.appId,
      assetType: asset.slot.assetType,
      suffix: asset.slot.suffix,
      extension: asset.extension,
      bytes: asset.bytes,
      gridDir,
      bridge,
      label: asset.slot.key,
    });
    const applied = mode !== null;
    if (mode === 'file') {
      anyViaFile = true;
    }

    if (applied) {
      written.push({
        name: artworkFileName(params.appId, asset.slot.suffix, asset.extension),
        hash: sha256(asset.bytes),
        assetType: asset.slot.assetType,
      });
      installed.push(asset.slot.key);
    }
  }

  // Persist even on total failure — user files may already have been moved
  // aside, and those backups need an owner.
  writeRecord(target, params.appId, { written, backups });

  if (installed.length === 0) {
    return { mode: 'noop', installed: [], reason: 'Every slot failed to apply' };
  }

  const mode: ApplyMode = anyViaFile || !bridge ? 'file' : 'cef';
  console.log(
    `[SteamArtwork] App ${params.appId} installed ${installed.join(', ')} via ${mode}`
  );
  return { mode, installed };
}

export type RevertMode = 'none' | 'cef' | 'file' | 'failed';

/**
 * Undo `applySteamArtwork` — remove the files we wrote, restore what the user
 * had before. A no-op when we never touched this app.
 */
export async function removeSteamArtwork(
  appId: number,
  target: ArtworkTarget = nativeArtworkTarget()
): Promise<RevertMode> {
  const record = readRecord(target, appId);
  if (!record) {
    return 'none';
  }

  const { gridDir } = target;
  if (!gridDir) {
    return 'failed';
  }

  const bridge = target.live ? await getSteamBridge() : null;

  for (const entry of record.written) {
    const fullPath = path.join(gridDir, entry.name);
    if (!fs.existsSync(fullPath)) {
      continue;
    }
    // Replaced by the user since — leave it, and skip the bridge clear too, which
    // would delete their file.
    if (sha256FileSync(fullPath) !== entry.hash) {
      console.log(`[SteamArtwork] ${entry.name} was replaced by the user, keeping it`);
      continue;
    }

    // Clearing via the bridge drops the running client's cached image too, so the
    // library stops showing our art without a restart.
    if (bridge) {
      try {
        await bridge.invoke('clearArtwork', { appId, assetType: entry.assetType });
      } catch (error) {
        console.warn(`[SteamArtwork] Bridge clear failed for ${entry.name}:`, error);
      }
    }

    try {
      fs.unlinkSync(fullPath);
    } catch (error) {
      if (errnoCode(error) !== 'ENOENT') {
        console.warn(`[SteamArtwork] Failed to remove ${entry.name}:`, error);
      }
    }
  }

  let restoreFailed = false;
  for (const [gridName, backupName] of Object.entries(record.backups)) {
    const backupPath = path.join(target.stateDir, backupName);
    if (!fs.existsSync(backupPath)) {
      continue;
    }
    try {
      fs.mkdirSync(gridDir, { recursive: true });
      fs.copyFileSync(backupPath, path.join(gridDir, gridName));
      fs.unlinkSync(backupPath);
      console.log(`[SteamArtwork] Restored user artwork ${gridName}`);
    } catch (error) {
      restoreFailed = true;
      console.warn(`[SteamArtwork] Failed to restore ${gridName}:`, error);
    }
  }

  if (restoreFailed) {
    // Keep the record — it's the only thing pointing at the surviving backups.
    console.warn(`[SteamArtwork] App ${appId} partially reverted, keeping record`);
    return 'failed';
  }

  deleteRecord(target, appId);
  console.log(`[SteamArtwork] App ${appId} artwork reverted`);
  return bridge ? 'cef' : 'file';
}
