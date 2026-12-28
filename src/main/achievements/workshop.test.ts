import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkshopCatalogGame } from './workshop-plan';

const state = vi.hoisted(() => ({
  root: '',
  wanted: [] as string[],
  online: true,
  games: [] as WorkshopCatalogGame[],
  download: vi.fn(() => Promise.resolve([])),
  extracted: [] as { appId: number; strings: Record<string, { name: string }> }[],
}));

vi.mock('electron', () => ({
  app: { getPath: (name: string) => path.join(state.root, name) },
  net: { isOnline: () => state.online },
}));
vi.mock('@/main/installer/download-and-extract', () => ({
  downloadAndExtractArchive: state.download,
}));
vi.mock('@/main/db/games-repository', () => ({
  GamesRepository: {
    getInstance: () => ({
      getGamesByIds: (ids: string[]) =>
        state.games.filter((game) => ids.includes(game.id)),
    }),
  },
}));
vi.mock('@/main/utils/store-storage', () => ({
  getWorkshopAchievementsGameIds: () => state.wanted,
}));
vi.mock('./install', () => ({
  readAchievementStringsFromDir: () => Promise.resolve(state.extracted),
}));

import { saveAchievementStrings } from './strings-store';
import { reconcileWorkshopAchievements } from './workshop';

const WORKSHOP: WorkshopCatalogGame = {
  id: 'w1',
  kind: 'workshop',
  steam_app_id: 400,
  achievements_archive_path: 'w1/achievements.zip',
  achievements_archive_hash: 'new',
};
const STRINGS = [{ appId: 400, strings: { ACH: { name: 'Cake' } } }];

const stringsFile = (appId: number) =>
  path.join(state.root, 'userData', 'achievement-strings', `${appId}.json`);
const storedStrings = (appId: number) =>
  JSON.parse(fs.readFileSync(stringsFile(appId), 'utf8'));
const workDirs = () => fs.readdirSync(path.join(state.root, 'temp'));

beforeEach(() => {
  state.root = fs.mkdtempSync(path.join(os.tmpdir(), 'lbk-workshop-ach-'));
  fs.mkdirSync(path.join(state.root, 'temp'));
  state.wanted = ['w1'];
  state.online = true;
  state.games = [WORKSHOP];
  state.extracted = STRINGS;
  state.download.mockReset().mockResolvedValue([]);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(state.root, { recursive: true, force: true });
});

describe('reconcileWorkshopAchievements', () => {
  it('saves the strings of a subscribed translation once', async () => {
    expect(await reconcileWorkshopAchievements()).toBe(true);

    expect(storedStrings(400)).toMatchObject({
      gameId: 'w1',
      archiveHash: 'new',
      strings: STRINGS[0].strings,
    });
    expect(state.download).toHaveBeenCalledWith(
      expect.objectContaining({
        game: WORKSHOP,
        type: 'achievements',
        archivePath: 'w1/achievements.zip',
        archiveHash: 'new',
      })
    );
    expect(workDirs()).toEqual([]);

    expect(await reconcileWorkshopAchievements()).toBe(false);
    expect(state.download).toHaveBeenCalledTimes(1);
  });

  it('downloads a newer archive over the stored strings', async () => {
    saveAchievementStrings(STRINGS, { gameId: 'w1' }, 'old');

    expect(await reconcileWorkshopAchievements()).toBe(true);

    expect(storedStrings(400).archiveHash).toBe('new');
  });

  it('removes the strings once the subscription is gone or the box was unchecked', async () => {
    saveAchievementStrings(STRINGS, { gameId: 'w1' }, 'new');
    state.wanted = [];

    expect(await reconcileWorkshopAchievements()).toBe(true);

    expect(fs.existsSync(stringsFile(400))).toBe(false);
    expect(state.download).not.toHaveBeenCalled();
  });

  it('leaves the strings of a regular translation alone', async () => {
    saveAchievementStrings(STRINGS, { gameId: 'r1', gamePath: state.root }, 'old');
    state.wanted = [];
    state.games = [{ ...WORKSHOP, id: 'r1', kind: 'regular' }];

    expect(await reconcileWorkshopAchievements()).toBe(false);

    expect(storedStrings(400).gameId).toBe('r1');
  });

  it.each([
    ['the download fails', () => state.download.mockRejectedValue(new Error('offline'))],
    [
      'there is no connection',
      () => {
        state.online = false;
      },
    ],
    [
      'the archive has no Ukrainian strings',
      () => {
        state.extracted = [];
      },
    ],
  ])('saves nothing and reports no change when %s', async (_, arrange) => {
    arrange();

    expect(await reconcileWorkshopAchievements()).toBe(false);

    expect(fs.existsSync(stringsFile(400))).toBe(false);
    expect(workDirs()).toEqual([]);
  });
});
