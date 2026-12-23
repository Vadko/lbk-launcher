import { describe, expect, it } from 'vitest';
import { twitchThumbnail } from './twitchThumbnail';

describe('twitchThumbnail', () => {
  it.each([
    [
      'fills the size and busts the cache',
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_x-{width}x{height}.jpg',
      '2026-12-20T12:00:00Z',
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_x-440x248.jpg?t=2026-12-20T12%3A00%3A00Z',
    ],
    [
      'keeps a URL without placeholders',
      'https://example.com/fixed.jpg?a=1',
      '2026-12-20T12:00:00Z',
      'https://example.com/fixed.jpg?a=1&t=2026-12-20T12%3A00%3A00Z',
    ],
    [
      'adds nothing without a snapshot time',
      'https://example.com/{width}x{height}.jpg',
      null,
      'https://example.com/440x248.jpg',
    ],
    [
      'returns a malformed URL as it is',
      'not a url',
      '2026-12-20T12:00:00Z',
      'not a url',
    ],
    ['returns an empty URL as it is', '', '2026-12-20T12:00:00Z', ''],
  ])('%s', (_, url, fetchedAt, expected) => {
    expect(twitchThumbnail(url, fetchedAt)).toBe(expected);
  });
});
