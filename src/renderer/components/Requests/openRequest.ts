import type { TranslationRequest } from '@/shared/translation-requests-types';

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
    await window.electronAPI.openLinkInApp(storeUrl);
  }
}
