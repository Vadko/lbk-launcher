import { describe, expect, it } from 'vitest';
import { formatDownloads } from '@/shared/formatters';
import { t } from '@/shared/i18n/i18n';
import { buildTranslationsFile, type SteamLibraryGame } from './steam-library-file';

const game = (overrides: Partial<SteamLibraryGame> = {}): SteamLibraryGame => ({
  steam_app_id: 10,
  approved: true,
  hide: false,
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

const infoOf = (overrides: Partial<SteamLibraryGame>) =>
  buildTranslationsFile([game(overrides)]).apps['10'][0].info;

const completed = t('gameStatus.completed');
const manual = t('filterOptions.translationType.manual');
const downloads = t('steamLibrary.downloads', { amount: formatDownloads(1234) });

describe('buildTranslationsFile', () => {
  it.each<[string, Partial<SteamLibraryGame>, string]>([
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
      'a status only a newer server knows',
      JSON.parse('{"status":"paused"}'),
      `${t('statusBadge.unknown')} · 100% · ${manual} · ${downloads}`,
    ],
  ])('describes %s', (_case, overrides, expected) => {
    expect(infoOf(overrides)).toBe(expected);
  });

  it('groups translations of one app in the order given', () => {
    const file = buildTranslationsFile([
      game({ id: 'a' }),
      game({ id: 'b', steam_app_id: 20 }),
      game({ id: 'c' }),
    ]);
    expect(file.apps['10'].map((entry) => entry.id)).toEqual(['a', 'c']);
    expect(file.apps['20'].map((entry) => entry.id)).toEqual(['b']);
  });

  it.each<[string, Partial<SteamLibraryGame>]>([
    ['hidden, also when the player unlocked it', { hide: true }],
    ['unapproved', { approved: false }],
    ['without a Steam app id', { steam_app_id: null }],
  ])('leaves out an entry that is %s', (_case, overrides) => {
    expect(buildTranslationsFile([game(overrides)]).apps).toEqual({});
  });

  it('falls back to the id for an empty slug', () => {
    expect(buildTranslationsFile([game({ slug: '' })]).apps['10'][0].slug).toBe('id-1');
  });

  it('changes the stamp with the content only', () => {
    const { stamp } = buildTranslationsFile([game()]);
    expect(buildTranslationsFile([game()]).stamp).toBe(stamp);
    expect(buildTranslationsFile([game({ likes: 1 })]).stamp).not.toBe(stamp);
  });
});
