import { getGameGroupKey } from '@/shared/game-filters';
import type { Game, SpecialFilterType } from '@/shared/types';
import { deriveGroupNaming } from '../../utils/groupName';
import { groupsWithUpdatesFirst } from '../../utils/groupsWithUpdatesFirst';
import type { GameGroup } from './types';

const UPDATES_FIRST_FILTERS = new Set<SpecialFilterType | null>([
  'installed-translations',
  'installed-games',
]);

// Group games by steam_app_id first; fallback to slug/id (SQL lists each game's translations together, best first)
export function buildGameGroups(
  games: readonly Game[],
  specialFilter: SpecialFilterType | null,
  gamesWithUpdates: ReadonlySet<string>
): GameGroup[] {
  const groupMap = new Map<string, GameGroup>();

  for (const game of games) {
    const key = getGameGroupKey(game);
    const existing = groupMap.get(key);

    if (existing) {
      existing.translations.push(game);
      continue;
    }

    groupMap.set(key, {
      key,
      name: game.name,
      translations: [game],
      variantById: new Map(),
    });
  }

  // Preserve group order from SQL (first appearance of each key)
  const sortedGroups = Array.from(groupMap.values());
  const gameGroups = UPDATES_FIRST_FILTERS.has(specialFilter)
    ? groupsWithUpdatesFirst(sortedGroups, gamesWithUpdates)
    : sortedGroups;

  for (const group of gameGroups) {
    // e.g. "Stray (no voice acting)" → name="Stray", variant="(no voice acting)"
    const naming = deriveGroupNaming(group.translations);
    group.name = naming.name;
    group.variantById = naming.variantById;
  }

  return gameGroups;
}
