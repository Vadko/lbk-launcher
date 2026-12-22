// Text LBK writes in its own UI language, so the plugin needs no dictionary.
export const LIBRARY_LABELS = [
  'link',
  'title',
  'open',
  'more',
  'toggle',
  'toggleHint',
] as const;

export type LibraryLabels = Record<(typeof LIBRARY_LABELS)[number], string>;

export interface TranslationEntry {
  id: string;
  slug: string;
  team: string;
  // Status, percent, version and likes as one finished line.
  info: string;
}

export interface TranslationsFile {
  v: 1;
  stamp: string;
  labels: LibraryLabels;
  // By Steam app id, in display order.
  apps: Record<string, TranslationEntry[]>;
}
