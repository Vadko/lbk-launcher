import * as z from 'zod/mini';
import { boundedText } from './bounded-text';
import type { LbkPageFile } from './lbk-page-file';

const linkSchema = z.object({
  label: boundedText(64),
  url: boundedText(512).check(z.regex(/^https:\/\/\S+$/)),
});

const newsSchema = z.object({
  version: boundedText(32),
  date: boundedText(64),
  title: boundedText(256),
  highlights: z.array(boundedText(2048)).check(z.minLength(1), z.maxLength(100)),
});

const fileSchema = z.object({
  v: z.literal(1),
  labels: z.object({
    news: boundedText(128),
    type: boundedText(128),
    more: boundedText(128),
    toggle: boundedText(128),
    toggleHint: boundedText(512),
  }),
  links: z.array(z.unknown()),
  image: z.string().check(z.maxLength(100_000), z.regex(/^data:image\//)),
  news: z.array(z.unknown()),
});

export type LbkPage = Omit<LbkPageFile, 'v' | 'stamp'>;

export function parseLbkPage(raw: unknown): LbkPage | null {
  const file = fileSchema.safeParse(raw).data;
  if (!file) {
    return null;
  }
  return {
    labels: file.labels,
    image: file.image,
    // A broken item is dropped alone, so the rest still shows.
    links: file.links.flatMap((item) => linkSchema.safeParse(item).data ?? []),
    news: file.news.flatMap((item) => newsSchema.safeParse(item).data ?? []),
  };
}
