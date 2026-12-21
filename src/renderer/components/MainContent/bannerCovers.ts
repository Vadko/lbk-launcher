import { A, pipe } from '@mobily/ts-belt';
import type { Game } from '@/shared/types';
import { getGameImageUrl } from '../../utils/imageUrl';

export interface BannerCover {
  id: string;
  url: string | null;
}

export const bannerCovers = (
  games: readonly Game[],
  count: number
): readonly BannerCover[] =>
  pipe(
    games,
    A.filter((game) => !game.is_adult && Boolean(game.capsule_path)),
    A.take(count),
    A.map((game) => ({
      id: game.id,
      url: getGameImageUrl(game.capsule_path, game.updated_at),
    }))
  );
