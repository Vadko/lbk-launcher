import type {
  LibraryLabels,
  TranslationEntry,
  TranslationsFile,
} from '@lbk/bridge-core/library-translations-file';
import { A, D, pipe } from '@mobily/ts-belt';
import { sha256 } from '@/main/utils/hash';
import { formatDownloads } from '@/shared/formatters';
import { t } from '@/shared/i18n/i18n';
import { averageProgress } from '@/shared/translation-progress';
import type { Game, TranslationTypeFilterType } from '@/shared/types';

const STATUS_TEXT: Record<NonNullable<Game['status']>, () => string> = {
  completed: () => t('gameStatus.completed'),
  'tech-improvement': () => t('gameStatus.tech-improvement'),
  'in-progress': () => t('gameStatus.in-progress'),
  planned: () => t('gameStatus.planned'),
};
const statusTexts = new Map<string, () => string>(Object.entries(STATUS_TEXT));

export type SteamLibraryGame = Pick<
  Game,
  | 'id'
  | 'slug'
  | 'team'
  | 'status'
  | 'kind'
  | 'ai'
  | 'translation_progress'
  | 'editing_progress'
  | 'downloads'
  | 'likes'
  | 'steam_app_id'
  | 'approved'
  | 'hide'
>;

// Decky serves the file without a token, so an entry unlocked by code stays out, unlike in LBK's own list.
export const isPublicGame = ({ approved, hide }: Pick<Game, 'approved' | 'hide'>) =>
  approved && !hide;

function translationType(ai: string | null): TranslationTypeFilterType {
  if (ai === null) {
    return 'manual';
  }
  return ai === 'edited' ? 'ai-edited' : 'ai';
}

function infoText(game: SteamLibraryGame): string {
  return [
    statusTexts.get(game.status)?.() ?? t('statusBadge.unknown'),
    `${Math.round(averageProgress(game))}%`,
    t(`filterOptions.translationType.${translationType(game.ai)}`),
    game.kind === 'workshop' ? t('steamLibrary.workshop') : null,
    game.status === 'planned'
      ? null
      : t('steamLibrary.downloads', { amount: formatDownloads(game.downloads ?? 0) }),
    game.likes ? `♥ ${game.likes}` : null,
  ]
    .filter((part) => part !== null)
    .join(' · ');
}

const toEntry = (game: SteamLibraryGame): TranslationEntry => ({
  id: game.id,
  slug: game.slug || game.id,
  team: game.team,
  info: infoText(game),
});

export function buildTranslationsFile(
  games: readonly SteamLibraryGame[]
): TranslationsFile {
  const labels: LibraryLabels = {
    link: t('steamLibrary.link'),
    title: t('steamLibrary.title'),
    open: t('steamLibrary.open'),
    more: t('steamLibrary.more'),
    toggle: t('steamLibrary.toggle'),
    toggleHint: t('steamLibrary.toggleHint'),
    unknownTeam: t('gameCard.unknownAuthor'),
  };
  const apps = pipe(
    games,
    A.filter((game) => game.steam_app_id !== null && isPublicGame(game)),
    A.groupBy((game) => String(game.steam_app_id)),
    D.map((translations) => A.map(translations ?? [], toEntry))
  );
  const stamp = sha256(JSON.stringify({ labels, apps })).slice(0, 16);
  return { v: 1, stamp, labels, apps };
}
