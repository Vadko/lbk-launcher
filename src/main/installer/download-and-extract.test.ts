import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs';
import * as http from 'node:http';
import type { AddressInfo } from 'node:net';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game, InstallOptions } from '@/shared/types';

const REPO = path.resolve(__dirname, '../../..');
const state = vi.hoisted(() => ({ userData: '', getSignedDownloadUrl: vi.fn() }));

vi.mock('electron', () => ({
  app: { isPackaged: false, getAppPath: () => REPO, getPath: () => state.userData },
}));
vi.mock('@/main/tracking', () => ({ getSignedDownloadUrl: state.getSignedDownloadUrl }));

vi.spyOn(console, 'log').mockImplementation(() => undefined);
vi.spyOn(console, 'warn').mockImplementation(() => undefined);
vi.spyOn(console, 'error').mockImplementation(() => undefined);

const { createZip } = await import('./archive');
const {
  abortDownload,
  endDownload,
  getPausedDownloadState,
  pauseDownload,
  startDownload,
} = await import('./download');
const { downloadAndExtractArchive } = await import('./download-and-extract');
const { PausedSignal } = await import('./errors');
const { partialDownloadBytes } = await import('./files');
const { sha256File } = await import('@/main/utils/hash');

const GAME = { id: 'game-1' } as Game;
const OPTIONS = { installText: true, platform: 'steam' } as InstallOptions;
const CHUNK = 64 * 1024;

// How the server answers each GET in turn; past the list it serves the requested range in full
type Answer = 'stall' | 'reset' | 'whole-file' | 'missing';

const ctx: {
  root: string;
  server: http.Server | null;
  archive: string;
  archiveHash: string;
  ranges: (string | undefined)[];
  answers: Answer[];
} = { root: '', server: null, archive: '', archiveHash: '', ranges: [], answers: [] };

const partFile = () => path.join(ctx.root, 'temp', 'game-1_text.zip.part');
const pausedFile = () => path.join(state.userData, 'paused-downloads', 'game-1.json');

function download(archivePath = 'v1/archive.zip') {
  return downloadAndExtractArchive({
    game: GAME,
    type: 'text',
    archivePath,
    archiveHash: ctx.archiveHash,
    downloadDir: path.join(ctx.root, 'temp'),
    extractDir: path.join(ctx.root, 'temp', 'game-1_extract'),
    downloadContext: { options: OPTIONS, customGamePath: '/games/one' },
  });
}

async function pauseMidway(): Promise<void> {
  ctx.answers = ['stall'];
  const paused = expect(download()).rejects.toBeInstanceOf(PausedSignal);
  await vi.waitFor(() => expect(fs.statSync(partFile()).size).toBe(CHUNK));
  pauseDownload(GAME.id);
  await paused;
}

beforeEach(async () => {
  ctx.root = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-download-'));
  state.userData = path.join(ctx.root, 'user-data');
  fs.mkdirSync(path.join(ctx.root, 'temp'));
  fs.mkdirSync(path.join(ctx.root, 'files'));
  fs.writeFileSync(path.join(ctx.root, 'files', 'text.bin'), randomBytes(CHUNK * 8));
  ctx.archive = path.join(ctx.root, 'archive.zip');
  await createZip(path.join(ctx.root, 'files'), ctx.archive);
  ctx.archiveHash = await sha256File(ctx.archive);

  ctx.ranges = [];
  ctx.answers = [];
  const server = http.createServer((request, response) => {
    const body = fs.readFileSync(ctx.archive);
    if (request.method === 'HEAD') {
      response.writeHead(200, { 'Content-Length': body.length }).end();
      return;
    }
    const { range } = request.headers;
    ctx.ranges.push(range);
    const answer = ctx.answers.shift();
    if (answer === 'missing') {
      response.writeHead(404).end();
      return;
    }
    const from =
      answer === 'whole-file' ? 0 : Number(/bytes=(\d+)-/.exec(range ?? '')?.[1] ?? 0);
    response.writeHead(from ? 206 : 200, {
      'Content-Length': body.length - from,
      ...(from
        ? { 'Content-Range': `bytes ${from}-${body.length - 1}/${body.length}` }
        : {}),
    });
    if (answer === 'stall' || answer === 'reset') {
      response.write(body.subarray(from, from + CHUNK));
      if (answer === 'reset') {
        setTimeout(() => request.socket.destroy(), 50);
      }
      return;
    }
    response.end(body.subarray(from));
  });
  ctx.server = server;
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  state.getSignedDownloadUrl.mockReset().mockResolvedValue({
    success: true,
    downloadUrl: `http://127.0.0.1:${port}/archive.zip`,
    expiresIn: 3600,
  });
});

afterEach(() => {
  vi.useRealTimers();
  ctx.server?.closeAllConnections();
  ctx.server?.close();
  fs.rmSync(ctx.root, { recursive: true, force: true });
});

describe('an install run again after a pause', () => {
  it('logs the pause as no failure', async () => {
    vi.mocked(console.warn).mockClear();
    vi.mocked(console.error).mockClear();

    await pauseMidway();

    expect([
      vi.mocked(console.warn).mock.calls,
      vi.mocked(console.error).mock.calls,
    ]).toEqual([[], []]);
  });

  it('saves what the resume needs', async () => {
    await pauseMidway();

    expect(getPausedDownloadState(GAME.id)).toMatchObject({
      archivePath: 'v1/archive.zip',
      options: OPTIONS,
      customGamePath: '/games/one',
    });
  });

  it('goes on from the bytes on disk with the same link, and extracts the archive', async () => {
    await pauseMidway();

    await expect(download()).resolves.toEqual([path.join('files', 'text.bin')]);
    expect(ctx.ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(1);
    expect(getPausedDownloadState(GAME.id)).toBeNull();
  });

  it('asks for a new link once the saved one is about to expire', async () => {
    await pauseMidway();
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 56 * 60 * 1000 });

    await expect(download()).resolves.toHaveLength(1);
    expect(ctx.ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(2);
  });

  it('starts over when a newer archive came out during the pause', async () => {
    await pauseMidway();

    await expect(download('v2/archive.zip')).resolves.toHaveLength(1);
    expect(ctx.ranges).toEqual([undefined, undefined]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(2);
  });

  it('keeps the bytes of a pause saved by an older launcher and goes on with a new link', async () => {
    await pauseMidway();
    const {
      archivePath: _archivePath,
      urlExpiresAt: _urlExpiresAt,
      ...older
    } = JSON.parse(fs.readFileSync(pausedFile(), 'utf8'));
    fs.writeFileSync(pausedFile(), JSON.stringify(older));

    await expect(download()).resolves.toHaveLength(1);
    expect(ctx.ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(2);
  });

  it('keeps the saved link when the resumed download fails, for the next try', async () => {
    await pauseMidway();
    ctx.answers = ['missing'];

    await expect(download()).rejects.toThrow();
    expect(getPausedDownloadState(GAME.id)).toMatchObject({
      archivePath: 'v1/archive.zip',
    });
  });
});

describe('a download that goes on from a partial file', () => {
  it('continues from the bytes the failed attempt appended', async () => {
    await pauseMidway();
    ctx.answers = ['reset'];

    await expect(download()).resolves.toHaveLength(1);
    expect(ctx.ranges).toEqual([undefined, `bytes=${CHUNK}-`, `bytes=${CHUNK * 2}-`]);
  });

  it('starts the file over when the server ignores the range', async () => {
    await pauseMidway();
    ctx.answers = ['whole-file'];

    await expect(download()).resolves.toHaveLength(1);
    expect(ctx.ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
  });

  it('ends as a pause when the pause lands while a failed attempt waits to retry', async () => {
    ctx.answers = ['reset'];
    const run = expect(download()).rejects.toBeInstanceOf(PausedSignal);
    await vi.waitFor(() => expect(fs.statSync(partFile()).size).toBe(CHUNK));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(pauseDownload(GAME.id)).not.toBeNull();

    await run;
    expect(getPausedDownloadState(GAME.id)).not.toBeNull();
  });

  it('counts its bytes toward the space the install needs', async () => {
    await pauseMidway();

    await expect(
      partialDownloadBytes(path.join(ctx.root, 'temp'), GAME.id)
    ).resolves.toBe(CHUNK);
  });
});

describe('downloads of two games', () => {
  it('are paused and cancelled each on their own', () => {
    const first = startDownload('game-a', null);
    const second = startDownload('game-b', null);

    abortDownload('game-a');
    endDownload('game-b', first);

    expect([first.signal.aborted, second.signal.aborted]).toEqual([true, false]);
    abortDownload('game-b');
    expect(second.signal.aborted).toBe(true);
  });
});
