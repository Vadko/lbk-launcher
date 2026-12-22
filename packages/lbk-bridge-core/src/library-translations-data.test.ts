import { describe, expect, it } from 'vitest';
import { parseLibraryTranslations } from './library-translations-data';

const labels = {
  link: 'Link',
  title: 'Title',
  open: 'Open',
  more: 'More',
  toggle: 'Show',
  toggleHint: 'Hint',
  unknownTeam: 'Unknown',
};
const entry = { id: 'a', slug: 'game', team: 'Team', info: 'Done' };
const file = (apps: unknown) => ({ v: 1, stamp: 's', labels, apps });

describe('parseLibraryTranslations', () => {
  it('reads entries by numeric app id', () => {
    const data = parseLibraryTranslations(file({ 10: [entry] }));
    expect(data?.labels).toEqual(labels);
    expect(data?.apps.get(10)).toEqual([entry]);
  });

  it('keeps a translation whose team has no name', () => {
    const unnamed = { ...entry, team: '' };
    const data = parseLibraryTranslations(file({ 10: [unnamed] }));
    expect(data?.apps.get(10)).toEqual([unnamed]);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['text', 'broken'],
    ['another version', { ...file({}), v: 2 }],
    ['missing labels', { v: 1, apps: {} }],
    ['apps that are a list', file([])],
  ])('refuses %s', (_case, raw) => {
    expect(parseLibraryTranslations(raw)).toBeNull();
  });

  it.each<[string, unknown]>([
    ['an entry without a team', { ...entry, team: undefined }],
    ['an empty id', { ...entry, id: '' }],
    ['an oversized info', { ...entry, info: 'x'.repeat(5000) }],
    ['a number', 5],
  ])('drops %s and keeps its neighbour', (_case, broken) => {
    const data = parseLibraryTranslations(file({ 10: [broken, entry] }));
    expect(data?.apps.get(10)).toEqual([entry]);
  });

  it.each<[string, Record<string, unknown>]>([
    ['a key that is no app id', { game: [entry] }],
    ['an app with only broken entries', { 20: [5] }],
    ['an app that is no list', { 20: entry }],
  ])('leaves out %s', (_case, apps) => {
    const data = parseLibraryTranslations(file({ ...apps, 10: [entry] }));
    expect([...(data?.apps.keys() ?? [])]).toEqual([10]);
  });
});
