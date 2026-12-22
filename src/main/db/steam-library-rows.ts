import type { Game } from '@/shared/types';
import { getDatabase } from './database';

// Decky serves the file these rows go to without a token, so an entry unlocked by code stays out, unlike in VISIBLE_GAMES_SQL.
const PUBLIC_GAMES_SQL = 'approved = 1 AND hide = 0';

const STATUS_RANK: Record<NonNullable<Game['status']>, number> = {
  completed: 0,
  'tech-improvement': 1,
  'in-progress': 2,
  planned: 3,
};
const ranks = new Map<string, number>(Object.entries(STATUS_RANK));

export interface SteamLibraryRow {
  appId: number;
  id: string;
  slug: string;
  team: string;
  status: string;
  kind: string;
  translation_progress: number;
  editing_progress: number;
  ai: string | null;
  downloads: number;
  likes: number;
}

const rankOf = (row: SteamLibraryRow): number => ranks.get(row.status) ?? ranks.size;

export function readSteamLibraryRows(hideAi: boolean): SteamLibraryRow[] {
  const rows = getDatabase()
    .prepare(
      `SELECT steam_app_id AS appId, id, COALESCE(NULLIF(slug, ''), id) AS slug, team,
              status, kind, ai, COALESCE(translation_progress, 0) AS translation_progress,
              COALESCE(editing_progress, 0) AS editing_progress,
              COALESCE(downloads, 0) AS downloads, COALESCE(likes, 0) AS likes
       FROM games
       WHERE ${PUBLIC_GAMES_SQL} AND steam_app_id IS NOT NULL${hideAi ? ' AND ai IS NULL' : ''}`
    )
    .all() as SteamLibraryRow[];
  return rows.sort(
    (a, b) =>
      rankOf(a) - rankOf(b) || b.likes - a.likes || a.team.localeCompare(b.team, 'uk')
  );
}

export function isPublicGame(gameId: string): boolean {
  return (
    getDatabase()
      .prepare(`SELECT 1 FROM games WHERE id = ? AND ${PUBLIC_GAMES_SQL}`)
      .get(gameId) !== undefined
  );
}
