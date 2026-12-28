// Text LBK writes in its own UI language, so the plugin needs no dictionary.
export type LbkPageLabels = Record<
  'news' | 'type' | 'more' | 'toggle' | 'toggleHint',
  string
>;

export interface LbkPageLink {
  label: string;
  url: string;
}

export interface LbkPageNews {
  version: string;
  // Ready to show, in LBK's language.
  date: string;
  title: string;
  highlights: readonly string[];
}

export interface LbkPageFile {
  v: 1;
  stamp: string;
  labels: LbkPageLabels;
  links: readonly LbkPageLink[];
  // A data: URL, as the plugin's data folder takes only its listed files.
  image: string;
  // Newest first.
  news: readonly LbkPageNews[];
}
