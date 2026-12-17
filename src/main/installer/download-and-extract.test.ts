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
const { partialDownloadBytes } = await import('./files');
const { sha256File } = await import('@/main/utils/hash');

const GAME = { id: 'game-1' } as Game;
const OPTIONS = { installText: true, platform: 'steam' } as InstallOptions;
const CHUNK = 64 * 1024;

// How the server answers each GET in turn; past the list it serves the requested range in full
type Answer = 'stall' | 'reset' | 'whole-file' | 'missing';

let root: string;
let server: http.Server;
let archive: string;
let archiveHash: string;
let ranges: (string | undefined)[];
let answers: Answer[];

const partFile = () => path.join(root, 'temp', 'game-1_text.zip.part');
const pausedFile = () => path.join(state.userData, 'paused-downloads', 'game-1.json');

function download(archivePath = 'v1/archive.zip') {
  return downloadAndExtractArchive({
    game: GAME,
    type: 'text',
    archivePath,
    archiveHash,
    downloadDir: path.join(root, 'temp'),
    extractDir: path.join(root, 'temp', 'game-1_extract'),
    downloadContext: { options: OPTIONS, customGamePath: '/games/one' },
  });
}

async function pauseMidway(): Promise<void> {
  answers = ['stall'];
  const paused = expect(download()).rejects.toThrow('PAUSED');
  await vi.waitFor(() => expect(fs.statSync(partFile()).size).toBe(CHUNK));
  pauseDownload(GAME.id);
  await paused;
}

beforeEach(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-download-'));
  state.userData = path.join(root, 'user-data');
  fs.mkdirSync(path.join(root, 'temp'));
  fs.mkdirSync(path.join(root, 'files'));
  fs.writeFileSync(path.join(root, 'files', 'text.bin'), randomBytes(CHUNK * 8));
  archive = path.join(root, 'archive.zip');
  await createZip(path.join(root, 'files'), archive);
  archiveHash = await sha256File(archive);

  ranges = [];
  answers = [];
  server = http.createServer((request, response) => {
    const body = fs.readFileSync(archive);
    if (request.method === 'HEAD') {
      response.writeHead(200, { 'Content-Length': body.length }).end();
      return;
    }
    const { range } = request.headers;
    ranges.push(range);
    const answer = answers.shift();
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
  server.closeAllConnections();
  server.close();
  fs.rmSync(root, { recursive: true, force: true });
});

describe('an install run again after a pause', () => {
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
    expect(ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(1);
    expect(getPausedDownloadState(GAME.id)).toBeNull();
  });

  it('asks for a new link once the saved one is about to expire', async () => {
    await pauseMidway();
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 56 * 60 * 1000 });

    await expect(download()).resolves.toHaveLength(1);
    expect(ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(2);
  });

  it('starts over when a newer archive came out during the pause', async () => {
    await pauseMidway();

    await expect(download('v2/archive.zip')).resolves.toHaveLength(1);
    expect(ranges).toEqual([undefined, undefined]);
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
    expect(ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
    expect(state.getSignedDownloadUrl).toHaveBeenCalledTimes(2);
  });

  it('keeps the saved link when the resumed download fails, for the next try', async () => {
    await pauseMidway();
    answers = ['missing'];

    await expect(download()).rejects.toThrow();
    expect(getPausedDownloadState(GAME.id)).toMatchObject({
      archivePath: 'v1/archive.zip',
    });
  });
});

describe('a download that goes on from a partial file', () => {
  it('continues from the bytes the failed attempt appended', async () => {
    await pauseMidway();
    answers = ['reset'];

    await expect(download()).resolves.toHaveLength(1);
    expect(ranges).toEqual([undefined, `bytes=${CHUNK}-`, `bytes=${CHUNK * 2}-`]);
  });

  it('starts the file over when the server ignores the range', async () => {
    await pauseMidway();
    answers = ['whole-file'];

    await expect(download()).resolves.toHaveLength(1);
    expect(ranges).toEqual([undefined, `bytes=${CHUNK}-`]);
  });

  it('ends as a pause when the pause lands while a failed attempt waits to retry', async () => {
    answers = ['reset'];
    const run = expect(download()).rejects.toThrow('PAUSED');
    await vi.waitFor(() => expect(fs.statSync(partFile()).size).toBe(CHUNK));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(pauseDownload(GAME.id)).not.toBeNull();

    await run;
    expect(getPausedDownloadState(GAME.id)).not.toBeNull();
  });

  it('counts its bytes toward the space the install needs', async () => {
    await pauseMidway();

    await expect(partialDownloadBytes(path.join(root, 'temp'), GAME.id)).resolves.toBe(
      CHUNK
    );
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
