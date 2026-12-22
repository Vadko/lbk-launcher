import { describe, expect, it } from 'vitest';
import { formatDownloads } from '@/shared/formatters';
import { t } from '@/shared/i18n/i18n';
import type { SteamLibraryRow } from './db/steam-library-rows';
import { buildTranslationsFile } from './steam-library-file';

const row = (overrides: Partial<SteamLibraryRow> = {}): SteamLibraryRow => ({
  appId: 10,
  id: 'id-1',
  slug: 'game',
  team: 'Team',
  status: 'completed',
  kind: 'regular',
  translation_progress: 100,
  editing_progress: 100,
  ai: null,
  downloads: 1234,
  likes: 0,
  ...overrides,
});

const infoOf = (overrides: Partial<SteamLibraryRow>) =>
  buildTranslationsFile([row(overrides)]).apps['10'][0].info;

const completed = t('gameStatus.completed');
const manual = t('filterOptions.translationType.manual');
const downloads = t('steamLibrary.downloads', { amount: formatDownloads(1234) });

describe('buildTranslationsFile', () => {
  it.each<[string, Partial<SteamLibraryRow>, string]>([
    ['a completed translation', {}, `${completed} · 100% · ${manual} · ${downloads}`],
    [
      'one in progress',
      { status: 'in-progress', translation_progress: 100, editing_progress: 41 },
      `${t('gameStatus.in-progress')} · 71% · ${manual} · ${downloads}`,
    ],
    [
      'a Workshop entry with likes',
      { kind: 'workshop', likes: 4 },
      `${completed} · 100% · ${manual} · ${t('steamLibrary.workshop')} · ${downloads} · ♥ 4`,
    ],
    [
      'AI with human editing',
      { ai: 'edited' },
      `${completed} · 100% · ${t('filterOptions.translationType.ai-edited')} · ${downloads}`,
    ],
    [
      'AI alone',
      { ai: 'non-edited' },
      `${completed} · 100% · ${t('filterOptions.translationType.ai')} · ${downloads}`,
    ],
    [
      'fewer than 20 downloads',
      { downloads: 19 },
      `${completed} · 100% · ${manual} · ${t('steamLibrary.downloads', { amount: t('gameInfo.downloadsUnder20') })}`,
    ],
    [
      'a planned one, which has nothing to download',
      { status: 'planned', translation_progress: 0, editing_progress: 0, downloads: 0 },
      `${t('gameStatus.planned')} · 0% · ${manual}`,
    ],
    [
      'an unknown status',
      { status: 'paused' },
      `${t('statusBadge.unknown')} · 100% · ${manual} · ${downloads}`,
    ],
  ])('describes %s', (_case, overrides, expected) => {
    expect(infoOf(overrides)).toBe(expected);
  });

  it('groups translations of one app in the order given', () => {
    const file = buildTranslationsFile([
      row({ id: 'a' }),
      row({ id: 'b', appId: 20 }),
      row({ id: 'c' }),
    ]);
    expect(file.apps['10'].map((entry) => entry.id)).toEqual(['a', 'c']);
    expect(file.apps['20'].map((entry) => entry.id)).toEqual(['b']);
  });

  it('changes the stamp with the content only', () => {
    const { stamp } = buildTranslationsFile([row()]);
    expect(buildTranslationsFile([row()]).stamp).toBe(stamp);
    expect(buildTranslationsFile([row({ likes: 1 })]).stamp).not.toBe(stamp);
  });
});
