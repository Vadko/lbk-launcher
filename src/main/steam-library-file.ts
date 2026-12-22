import type {
  LibraryLabels,
  TranslationEntry,
  TranslationsFile,
} from '@lbk/bridge-core/library-translations-file';
import { sha256 } from '@/main/utils/hash';
import { formatDownloads } from '@/shared/formatters';
import { t } from '@/shared/i18n/i18n';
import { averageProgress } from '@/shared/translation-progress';
import type { Game, TranslationTypeFilterType } from '@/shared/types';
import type { SteamLibraryRow } from './db/steam-library-rows';

const STATUS_TEXT: Record<NonNullable<Game['status']>, () => string> = {
  completed: () => t('gameStatus.completed'),
  'tech-improvement': () => t('gameStatus.tech-improvement'),
  'in-progress': () => t('gameStatus.in-progress'),
  planned: () => t('gameStatus.planned'),
};
const statusTexts = new Map<string, () => string>(Object.entries(STATUS_TEXT));

function translationType(ai: string | null): TranslationTypeFilterType {
  if (ai === null) {
    return 'manual';
  }
  return ai === 'edited' ? 'ai-edited' : 'ai';
}

function infoText(row: SteamLibraryRow): string {
  return [
    statusTexts.get(row.status)?.() ?? t('statusBadge.unknown'),
    `${Math.round(averageProgress(row))}%`,
    t(`filterOptions.translationType.${translationType(row.ai)}`),
    row.kind === 'workshop' ? t('steamLibrary.workshop') : null,
    row.status === 'planned'
      ? null
      : t('steamLibrary.downloads', { amount: formatDownloads(row.downloads) }),
    row.likes > 0 ? `♥ ${row.likes}` : null,
  ]
    .filter((part) => part !== null)
    .join(' · ');
}

export function buildTranslationsFile(
  rows: readonly SteamLibraryRow[]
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
  const apps: Record<string, TranslationEntry[]> = {};
  for (const row of rows) {
    const { id, slug, team } = row;
    (apps[row.appId] ??= []).push({ id, slug, team, info: infoText(row) });
  }
  const stamp = sha256(JSON.stringify({ labels, apps })).slice(0, 16);
  return { v: 1, stamp, labels, apps };
}
