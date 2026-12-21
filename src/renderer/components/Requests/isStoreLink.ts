export const STORE_LINK_MAX_LENGTH = 500;
const SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i;
const STORE_HOST = /\.[a-z][a-z0-9-]*$/i;

// Mirrors storeUrlOf() in lbk-admin's translationRequestFields.ts, which adds a missing https:// itself
export function isStoreLink(text: string): boolean {
  const url = URL.parse(
    SCHEME.test(text)
      ? text.replace(/^http:/i, 'https:')
      : `https://${text.replace(/^\/\//, '')}`
  );
  return (
    url?.protocol === 'https:' &&
    STORE_HOST.test(url.hostname) &&
    url.href.length <= STORE_LINK_MAX_LENGTH
  );
}
