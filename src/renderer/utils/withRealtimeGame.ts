import {
  matchesAuthors,
  matchesContentTypes,
  matchesStatuses,
  matchesTags,
  matchesTranslationTypes,
} from '@/shared/game-filters';
import type {
  ContentTypeFilterType,
  Game,
  SpecialFilterType,
  TranslationTypeFilterType,
} from '@/shared/types';

export interface RealtimeGameFilters {
  searchQuery?: string;
  specialFilter?: SpecialFilterType | null;
  selectedStatuses?: string[];
  selectedAuthors?: string[];
  selectedTagIds?: number[];
  selectedContentTypes?: ContentTypeFilterType[];
  selectedTranslationTypes?: TranslationTypeFilterType[];
}

// Library membership comes from the library listeners, so a realtime row may only update or leave these lists
const LIBRARY_FILTERS: ReadonlySet<SpecialFilterType> = new Set<SpecialFilterType>([
  'installed-games',
  'installed-translations',
  'favorite-translations',
  'available-in-steam',
  'owned-gog-games',
  'owned-epic-games',
  'installed-xbox-games',
]);

function replaceAt(games: Game[], index: number, game: Game): Game[] {
  const next = [...games];
  next[index] = game;
  return next;
}

export function withRealtimeGame(
  games: Game[],
  updated: Game,
  filters: RealtimeGameFilters
): Game[] {
  const index = games.findIndex((game) => game.id === updated.id);
  const matchesGroups =
    matchesStatuses(updated, filters.selectedStatuses) &&
    matchesAuthors(updated, filters.selectedAuthors) &&
    matchesContentTypes(updated, filters.selectedContentTypes) &&
    matchesTags(updated, filters.selectedTagIds) &&
    matchesTranslationTypes(updated, filters.selectedTranslationTypes);

  if (filters.specialFilter && LIBRARY_FILTERS.has(filters.specialFilter)) {
    if (index === -1) {
      return games;
    }
    return matchesGroups
      ? replaceAt(games, index, updated)
      : games.filter((game) => game.id !== updated.id);
  }

  const query = filters.searchQuery?.toLowerCase();
  const matchesSearch = !query || updated.name.toLowerCase().includes(query);
  const belongs = matchesSearch && matchesGroups && updated.approved;

  if (index === -1) {
    return belongs ? [...games, updated] : games;
  }
  return belongs
    ? replaceAt(games, index, updated)
    : games.filter((game) => game.id !== updated.id);
}
