import { G } from '@mobily/ts-belt';
import * as z from 'zod/mini';
import { isAppId } from './achievement-page-url';
import type { LibraryLabels, TranslationEntry } from './library-translations-file';

const text = (max: number) => z.string().check(z.minLength(1), z.maxLength(max));

const entrySchema = z.object({
  id: text(128),
  slug: text(512),
  team: z.string().check(z.maxLength(2048)),
  info: text(512),
});

const fileSchema = z.object({
  v: z.literal(1),
  labels: z.object({
    link: text(128),
    title: text(128),
    open: text(128),
    more: text(128),
    toggle: text(128),
    toggleHint: text(512),
    unknownTeam: text(128),
  }),
  apps: z.record(z.string(), z.unknown()),
});

export interface LibraryTranslations {
  labels: LibraryLabels;
  apps: ReadonlyMap<number, readonly TranslationEntry[]>;
}

export function parseLibraryTranslations(raw: unknown): LibraryTranslations | null {
  const file = fileSchema.safeParse(raw).data;
  if (!file) {
    return null;
  }
  const apps = new Map<number, readonly TranslationEntry[]>();
  for (const [appid, list] of Object.entries(file.apps)) {
    const entries = (G.isArray(list) ? list : []).flatMap(
      (item: unknown) => entrySchema.safeParse(item).data ?? []
    );
    if (isAppId(appid) && entries.length > 0) {
      apps.set(Number(appid), entries);
    }
  }
  return { labels: file.labels, apps };
}
