import type { LbkShortcut } from './lbk-shortcut';
import type { TranslationEntry } from './library-translations-file';
import type { OpenRequests } from './open-requests';

const SITE = 'https://lbklauncher.com';

// The site turns a raw team name into its slug.
const openPageUrl = ({ slug, team }: TranslationEntry): string =>
  `${SITE}/open/${encodeURIComponent(slug)}/${encodeURIComponent(team)}`;

export const sitePageUrl = ({ slug }: TranslationEntry): string =>
  `${SITE}/games/${encodeURIComponent(slug)}`;

export interface OpenerDeps {
  requests: Pick<OpenRequests, 'ask' | 'askOnceConnected'>;
  // Only where the system browser cannot be relied on to start LBK: SteamOS opens Discover, Game Mode shows no browser.
  shortcut: LbkShortcut | null;
  openBrowser(url: string): void;
}

// Steam drops lbk:// links, so a closed LBK is started by its site in the system browser.
export function createOpener({ requests, shortcut, openBrowser }: OpenerDeps) {
  const state = { busy: false };
  return async (entry: TranslationEntry): Promise<void> => {
    if (state.busy) {
      return;
    }
    state.busy = true;
    try {
      const answer = await requests.ask(entry.id);
      if (answer === 'game-mode') {
        shortcut?.focus();
      } else if (answer === 'silent' && shortcut?.launch()) {
        requests.askOnceConnected(entry.id);
      } else if (answer === 'silent') {
        // The site has no /open page without a team.
        openBrowser(entry.team ? openPageUrl(entry) : sitePageUrl(entry));
      }
    } finally {
      state.busy = false;
    }
  };
}
