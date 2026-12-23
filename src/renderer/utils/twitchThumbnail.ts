const WIDTH = 440;
const HEIGHT = 248;

// Twitch's CDN keeps a preview frame for minutes, so the snapshot time asks for the current one
export function twitchThumbnail(url: string, fetchedAt: string | null): string {
  const sized = url.replace('{width}', String(WIDTH)).replace('{height}', String(HEIGHT));
  // Called during render, where new URL() on a malformed address would take the page down
  if (!fetchedAt || !URL.canParse(sized)) {
    return sized;
  }
  const result = new URL(sized);
  result.searchParams.set('t', fetchedAt);
  return result.toString();
}
