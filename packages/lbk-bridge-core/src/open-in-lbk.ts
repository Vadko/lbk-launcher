import type { TranslationEntry } from './library-translations-file';

const SITE = 'https://lbklauncher.com';

// The site turns a raw team name into its slug.
const openPageUrl = ({ slug, team }: TranslationEntry): string =>
  `${SITE}/open/${encodeURIComponent(slug)}/${encodeURIComponent(team)}`;

export const sitePageUrl = ({ slug }: TranslationEntry): string =>
  `${SITE}/games/${encodeURIComponent(slug)}`;

interface OpenerDeps {
  ask(gameId: string): Promise<boolean>;
  openBrowser(url: string): void;
}

// Steam drops lbk:// links, so a closed LBK is started by its site in the system browser.
export function createOpener({ ask, openBrowser }: OpenerDeps) {
  let busy = false;
  return async (entry: TranslationEntry): Promise<void> => {
    if (busy) {
      return;
    }
    busy = true;
    try {
      if (!(await ask(entry.id))) {
        // The site has no /open page without a team.
        openBrowser(entry.team ? openPageUrl(entry) : sitePageUrl(entry));
      }
    } finally {
      busy = false;
    }
  };
}
