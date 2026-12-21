import { A } from '@mobily/ts-belt';

interface TranslationGroup {
  translations: readonly { id: string }[];
}

export function groupsWithUpdatesFirst<G extends TranslationGroup>(
  groups: readonly G[],
  gamesWithUpdates: ReadonlySet<string>
): G[] {
  const [withUpdates, rest] = A.partition(groups, (group) =>
    group.translations.some((game) => gamesWithUpdates.has(game.id))
  );
  return [...withUpdates, ...rest];
}
