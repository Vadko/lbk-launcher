import { parseLbkPage } from '@lbk/bridge-core/lbk-page-data';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '@/shared/i18n/i18n';
import { CURATOR_URL, DONATE_URL, SITE_URL, SUPPORT_BOT_URL } from '@/shared/links';
import { buildLbkPageFile } from './steam-lbk-page-file';

const IMAGE = 'data:image/jpeg;base64,AA';
const entry = (n: number) => ({
  version: `2.${n}.0`,
  date: `2026-12-${String(n).padStart(2, '0')}`,
  title: `Title ${n}`,
  highlights: ['One'],
});
const entries = (count: number) => Array.from({ length: count }, (_, i) => entry(i + 1));

afterEach(async () => {
  await i18n.changeLanguage('uk');
});

describe('buildLbkPageFile', () => {
  it('lists the newest version first, ten at most', () => {
    const { news } = buildLbkPageFile(entries(12), IMAGE);
    expect(news).toHaveLength(10);
    expect([news[0].version, news[9].version]).toEqual(['2.12.0', '2.3.0']);
  });

  it('keeps the calendar day of the changelog', () => {
    expect(buildLbkPageFile([entry(19)], IMAGE).news[0].date).toMatch(/^19 /);
  });

  it('links the site, the curator, support and donations in this order', () => {
    expect(buildLbkPageFile([], IMAGE).links.map(({ url }) => url)).toEqual([
      SITE_URL,
      CURATOR_URL,
      SUPPORT_BOT_URL,
      DONATE_URL,
    ]);
  });

  it('passes the check of the plugin whole', () => {
    const file = buildLbkPageFile(entries(3), IMAGE);
    const { labels, links, image, news } = file;
    expect(parseLbkPage(file)).toEqual({ labels, links, image, news });
  });

  it('changes the stamp with the language only', async () => {
    const before = buildLbkPageFile(entries(1), IMAGE);
    expect(buildLbkPageFile(entries(1), IMAGE).stamp).toBe(before.stamp);
    await i18n.changeLanguage('en');
    const after = buildLbkPageFile(entries(1), IMAGE);
    expect(after.stamp).not.toBe(before.stamp);
    expect(after.news[0].date).toContain('December');
  });
});
