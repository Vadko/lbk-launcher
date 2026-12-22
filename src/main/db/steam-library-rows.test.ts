import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: undefined as DatabaseSync | undefined }));

vi.mock('@/main/db/database', () => ({
  getDatabase: () => ({ prepare: (sql: string) => state.db?.prepare(sql) }),
}));

const { isPublicGame, readSteamLibraryRows } = await import('./steam-library-rows');

const BASE = {
  slug: 'game',
  team: 'Team',
  status: 'completed',
  kind: 'regular',
  translation_progress: 100 as number | null,
  editing_progress: 100 as number | null,
  downloads: 0 as number | null,
  likes: 0,
  steam_app_id: 10 as number | null,
  ai: null as string | null,
  approved: 1,
  hide: 0,
};

function insert(id: string, overrides: Partial<typeof BASE> = {}): void {
  const row = { id, ...BASE, ...overrides };
  const columns = Object.keys(row);
  state.db
    ?.prepare(
      `INSERT INTO games (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`
    )
    .run(...Object.values(row));
}

beforeEach(() => {
  state.db = new DatabaseSync(':memory:');
  state.db.exec(
    `CREATE TABLE games (id TEXT, slug TEXT, team TEXT, status TEXT, kind TEXT,
     translation_progress INTEGER, editing_progress INTEGER, downloads INTEGER, likes INTEGER, steam_app_id INTEGER,
     ai TEXT, approved INTEGER, hide INTEGER)`
  );
});

const ids = (hideAi = false) => readSteamLibraryRows(hideAi).map((row) => row.id);

describe('readSteamLibraryRows', () => {
  it.each<[string, Partial<typeof BASE>]>([
    ['hidden', { hide: 1 }],
    ['unapproved', { approved: 0 }],
    ['without a Steam app id', { steam_app_id: null }],
  ])('leaves out an entry that is %s', (_case, overrides) => {
    insert('shown');
    insert('left-out', overrides);
    expect(ids()).toEqual(['shown']);
  });

  it('leaves out AI entries only while the player hides them', () => {
    insert('human');
    insert('machine', { ai: 'edited' });
    expect(ids(true)).toEqual(['human']);
    expect(ids(false)).toEqual(['human', 'machine']);
  });

  it('orders by status, then likes, then team, with an unknown status last', () => {
    insert('future', { status: 'paused' });
    insert('planned', { status: 'planned' });
    insert('early', { status: 'in-progress', likes: 99 });
    insert('tech', { status: 'tech-improvement' });
    insert('done-b', { team: 'B' });
    insert('done-a', { team: 'A' });
    insert('done-liked', { team: 'Z', likes: 3 });
    expect(ids()).toEqual([
      'done-liked',
      'done-a',
      'done-b',
      'tech',
      'early',
      'planned',
      'future',
    ]);
  });

  it('reads the numbers of a translation, a missing one as zero', () => {
    insert('early', {
      translation_progress: 40,
      editing_progress: null,
      downloads: null,
    });
    expect(readSteamLibraryRows(false)[0]).toMatchObject({
      translation_progress: 40,
      editing_progress: 0,
      downloads: 0,
    });
  });

  it('falls back to the id for an empty slug', () => {
    insert('no-slug', { slug: '' });
    expect(readSteamLibraryRows(false)[0].slug).toBe('no-slug');
  });
});

describe('isPublicGame', () => {
  it.each([
    ['public', true],
    ['hidden', false],
    ['missing', false],
  ])('answers for a %s game', (id, expected) => {
    insert('public');
    insert('hidden', { hide: 1 });
    expect(isPublicGame(id)).toBe(expected);
  });
});
