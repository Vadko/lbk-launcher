import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noteServerDate, serverNow } from './server-clock';

const NOW = Date.parse('2026-12-20T12:00:00Z');
const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  noteServerDate(new Date(NOW).toUTCString());
});

afterEach(() => {
  vi.useRealTimers();
});

describe('serverNow', () => {
  it.each([
    ['a local clock two hours ahead', 'Sun, 20 Dec 2026 10:00:00 GMT', -120 * MINUTE],
    ['a local clock two hours behind', 'Sun, 20 Dec 2026 14:00:00 GMT', 120 * MINUTE],
    ['an answer without a date', null, 0],
    ['an unreadable date', 'yesterday', 0],
  ])('follows the server with %s', (_, date, offset) => {
    noteServerDate(date);
    vi.advanceTimersByTime(MINUTE);
    expect(serverNow()).toBe(NOW + offset + MINUTE);
  });
});
