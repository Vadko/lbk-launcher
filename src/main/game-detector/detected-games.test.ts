import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../../shared/types';
import { fetchGames } from '../api';
import { getDetectedGames } from './index';
import { getInstalledRegistryGamePaths } from './store-cache';

vi.mock('../api', () => ({ fetchGames: vi.fn(), fetchGamesByIds: vi.fn() }));
vi.mock('../wine/bottle-game-copies', () => ({ bottleGameCopies: () => [] }));
vi.mock('./steam', () => ({
  findSteamGame: vi.fn(),
  getInstalledSteamGamePaths: () => ['C:\\Steam\\steamapps\\common\\Portal 2'],
  getInstalledSteamGames: () => ({
    byFolder: new Map([['portal 2', 'C:\\Steam\\steamapps\\common\\Portal 2']]),
    byAppId: new Map(),
  }),
}));
vi.mock('./store-cache', () => ({
  getInstalledBattleNetGamePathsCached: () => [],
  getInstalledBottleGamePaths: () => [],
  getInstalledEpicGamePathsCached: () => [],
  getInstalledGOGGamePathsCached: () => [],
  getInstalledXboxGamePaths: () => [],
  getInstalledRegistryGamePaths: vi.fn(),
}));

function game(id: string, installPaths: Game['install_paths']): Game {
  return { id, steam_app_id: null, install_paths: installPaths } as Game;
}

const ENHANCED = game('enhanced', [
  { type: 'steam', path: 'Grand Theft Auto V Enhanced' },
  { type: 'epic', path: 'GTAVEnhanced' },
  { type: 'rockstar', path: 'Grand Theft Auto V Enhanced' },
]);

describe('getDetectedGames', () => {
  beforeEach(() => {
    vi.mocked(getInstalledRegistryGamePaths).mockReturnValue({
      rockstar: ['D:\\Games\\Grand Theft Auto V Enhanced'],
      uplay: [],
      ea: [],
    });
  });

  it.each([
    ['a Rockstar install despite a Steam entry first', ENHANCED, 'rockstar'],
    [
      'a Steam install by installdir',
      game('portal', [{ type: 'steam', path: 'Portal 2' }]),
      'steam',
    ],
  ])('labels %s with its own store', (_, entry, platform) => {
    vi.mocked(fetchGames).mockReturnValue({ games: [entry], total: 1 });

    expect(getDetectedGames()).toEqual([
      expect.objectContaining({ gameId: entry.id, platform }),
    ]);
  });

  it.each([
    [
      'a Rockstar folder',
      game('steam-only', [{ type: 'steam', path: 'Grand Theft Auto V Enhanced' }]),
    ],
    ['a Steam folder', game('ubisoft-only', [{ type: 'uplay', path: 'Portal 2' }])],
  ])('does not match a store entry against %s', (_, entry) => {
    vi.mocked(fetchGames).mockReturnValue({ games: [entry], total: 1 });

    expect(getDetectedGames()).toEqual([]);
  });
});
