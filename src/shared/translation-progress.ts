import type { Game } from './types';

// The one figure LBK shows for a translation: half translating, half editing.
export function averageProgress(
  game: Pick<Game, 'translation_progress' | 'editing_progress'>
): number {
  return (game.translation_progress + game.editing_progress) / 2;
}
