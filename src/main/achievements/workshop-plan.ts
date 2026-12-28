import type { Game } from '@/shared/types';

export type WorkshopCatalogGame = Pick<
  Game,
  | 'id'
  | 'kind'
  | 'steam_app_id'
  | 'achievements_archive_path'
  | 'achievements_archive_hash'
>;

interface WorkshopAchievementsInput<T> {
  // Subscribed here, with the achievements box left checked
  wanted: ReadonlySet<string>;
  games: readonly T[];
  stored: readonly { appid: number; gameId: string; archiveHash: string | null }[];
}

interface WorkshopAchievementsPlan<T> {
  install: T[];
  // Game ids whose strings go
  remove: string[];
}

// Steam installs a Workshop translation's files, so its strings follow the subscription, not an install record.
export function planWorkshopAchievements<T extends WorkshopCatalogGame>({
  wanted,
  games,
  stored,
}: WorkshopAchievementsInput<T>): WorkshopAchievementsPlan<T> {
  const workshop = games.filter((game) => game.kind === 'workshop');
  // An archive without a hash cannot tell a new version, so any strings of the game count.
  const isCurrent = (game: T) =>
    stored.some(
      (entry) =>
        entry.gameId === game.id &&
        (!game.achievements_archive_hash ||
          entry.archiveHash === game.achievements_archive_hash)
    );
  const isWanted = (game: T) => wanted.has(game.id);
  // Two wanted translations of one app share its strings file: the one that holds it keeps it, or each run would swap them.
  const yieldsToAnother = (game: T) =>
    stored.some(
      (entry) =>
        entry.appid === game.steam_app_id &&
        workshop.some(
          (other) => other.id !== game.id && other.id === entry.gameId && isWanted(other)
        )
    );
  return {
    install: workshop.filter(
      (game) =>
        isWanted(game) &&
        !!game.achievements_archive_path &&
        !isCurrent(game) &&
        !yieldsToAnother(game)
    ),
    remove: workshop
      .filter(
        (game) => !isWanted(game) && stored.some((entry) => entry.gameId === game.id)
      )
      .map((game) => game.id),
  };
}
