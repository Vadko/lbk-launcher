import { describe, expect, it } from 'vitest';
import { parseLbkPage } from './lbk-page-data';

const labels = {
  news: 'News',
  type: 'Update',
  more: 'More',
  toggle: 'Show',
  toggleHint: 'Hint',
};
const link = { label: 'Site', url: 'https://lbklauncher.com' };
const news = {
  version: '2.27.0',
  date: '19 December',
  title: 'Title',
  highlights: ['One'],
};
const FILE = {
  v: 1,
  stamp: 's',
  labels,
  links: [link],
  image: 'data:image/jpeg;base64,AA',
  news: [news],
};

describe('parseLbkPage', () => {
  it('takes a whole file', () => {
    expect(parseLbkPage(FILE)).toEqual({
      labels,
      links: [link],
      image: FILE.image,
      news: [news],
    });
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['another version', { ...FILE, v: 2 }],
    ['a missing label', { ...FILE, labels: { ...labels, more: undefined } }],
    ['a picture from the web', { ...FILE, image: 'https://example.com/a.jpg' }],
    ['no list of news', { ...FILE, news: 'none' }],
  ])('refuses %s', (_case, raw) => {
    expect(parseLbkPage(raw)).toBeNull();
  });

  it.each<[string, unknown]>([
    ['a steam: address', { label: 'Run', url: 'steam://run/10' }],
    ['a javascript: address', { label: 'Run', url: 'javascript:alert(1)' }],
    ['a plain http address', { label: 'Site', url: 'http://lbklauncher.com' }],
    ['an address with a space', { label: 'Site', url: 'https://a b' }],
    ['no label', { label: '', url: link.url }],
  ])('drops only the link with %s', (_case, broken) => {
    expect(parseLbkPage({ ...FILE, links: [broken, link] })?.links).toEqual([link]);
  });

  it.each<[string, unknown]>([
    ['no title', { ...news, title: undefined }],
    ['no changes', { ...news, highlights: [] }],
    ['a change that is not text', { ...news, highlights: [1] }],
  ])('drops only the version with %s', (_case, broken) => {
    expect(parseLbkPage({ ...FILE, news: [broken, news] })?.news).toEqual([news]);
  });
});
