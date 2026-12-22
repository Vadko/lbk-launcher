import { describe, expect, it } from 'vitest';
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
  progress: 100,
  version: '1.2',
  likes: 0,
  ...overrides,
});

const infoOf = (overrides: Partial<SteamLibraryRow>) =>
  buildTranslationsFile([row(overrides)]).apps['10'][0].info;

describe('buildTranslationsFile', () => {
  it.each<[string, Partial<SteamLibraryRow>, string]>([
    ['completed, without a percent', {}, `${t('gameStatus.completed')} · v1.2`],
    [
      'in progress, with a percent',
      { status: 'in-progress', progress: 70.4 },
      `${t('gameStatus.in-progress')} · 70% · v1.2`,
    ],
    [
      'a Workshop entry with likes',
      { kind: 'workshop', likes: 4 },
      `${t('gameStatus.completed')} · ${t('steamLibrary.workshop')} · v1.2 · ♥ 4`,
    ],
    [
      'a version that has its own v',
      { version: 'V2.0' },
      `${t('gameStatus.completed')} · v2.0`,
    ],
    ['no version', { version: null }, t('gameStatus.completed')],
    [
      'an unknown status',
      { status: 'paused' },
      `${t('statusBadge.unknown')} · 100% · v1.2`,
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
