import type { LbkPageFile } from '@lbk/bridge-core/lbk-page-file';
import { sha256 } from '@/main/utils/hash';
import { t } from '@/shared/i18n/i18n';
import { perLocale } from '@/shared/i18n/locale';
import { CURATOR_URL, DONATE_URL, SITE_URL, SUPPORT_BOT_URL } from '@/shared/links';
import type { ChangelogEntry } from '@/shared/types';

const MAX_NEWS = 10;

// The changelog holds bare dates, which are UTC midnight: local time would show the day before.
const dayFormat = perLocale(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
);

export function buildLbkPageFile(
  changelog: readonly ChangelogEntry[],
  image: string
): LbkPageFile {
  const content = {
    labels: {
      news: t('steamPage.news'),
      type: t('steamPage.type'),
      more: t('steamLibrary.more'),
      toggle: t('steamPage.toggle'),
      toggleHint: t('steamPage.toggleHint'),
    },
    links: [
      { label: t('steamPage.site'), url: SITE_URL },
      { label: t('steamPage.curator'), url: CURATOR_URL },
      { label: t('steamPage.support'), url: SUPPORT_BOT_URL },
      { label: t('steamPage.donate'), url: DONATE_URL },
    ],
    image,
    news: changelog
      .slice(-MAX_NEWS)
      .reverse()
      .map(({ version, date, title, highlights }) => ({
        version,
        date: dayFormat().format(new Date(date)),
        title,
        highlights,
      })),
  };
  const stamp = sha256(JSON.stringify(content)).slice(0, 16);
  return { v: 1, stamp, ...content };
}
