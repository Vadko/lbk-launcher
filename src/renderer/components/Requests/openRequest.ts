import type { TranslationRequest } from '@/shared/translation-requests-types';

function openStore(url: string): Promise<unknown> {
  const host = URL.parse(url)?.hostname ?? '';
  if (host === 'store.steampowered.com') {
    return window.electronAPI.openAppLink('steam', url);
  }
  if (host === 'store.epicgames.com' || host === 'www.epicgames.com') {
    return window.electronAPI.openAppLink('epic', url);
  }
  return window.electronAPI.openExternal(url);
}

// The translation's own page, which has the fundraiser and the install; the store until there is one
export async function openRequest(
  { translation, storeUrl }: Pick<TranslationRequest, 'translation' | 'storeUrl'>,
  navigate: (path: string) => void
): Promise<void> {
  const gameId =
    translation &&
    (await window.electronAPI.findDeepLinkGameId(translation.slug, translation.team));
  if (gameId) {
    navigate(`/game/${gameId}`);
  } else if (storeUrl) {
    await openStore(storeUrl);
  }
}
