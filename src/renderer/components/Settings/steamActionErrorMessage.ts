import { t } from '@/shared/i18n/i18n';
import type { SteamCollectionSyncFailure } from '@/shared/types';

const STEAM_ACTION_ERRORS: Record<
  SteamCollectionSyncFailure,
  (purpose: string) => string
> = {
  'steam-not-running': () => t('steamActionErrors.steamNotRunning'),
  'cef-unavailable': (purpose) => t('steamActionErrors.cefUnavailable', { purpose }),
  'cef-blocked': (purpose) => t('steamActionErrors.cefBlocked', { purpose }),
  'millennium-plugin-pending': (purpose) =>
    t('steamActionErrors.millenniumPluginPending', { purpose }),
  'millennium-outdated': (purpose) =>
    t('steamActionErrors.millenniumOutdated', { purpose }),
  'library-unavailable': () => t('steamActionErrors.libraryUnavailable'),
  'no-translated-games': () => t('steamActionErrors.noTranslatedGames'),
  'no-matches': () => t('steamActionErrors.noMatches'),
  failed: () => t('steamActionErrors.failed'),
};

export function steamActionErrorMessage(
  reason: SteamCollectionSyncFailure,
  purpose: string
): string {
  return STEAM_ACTION_ERRORS[reason](purpose);
}
