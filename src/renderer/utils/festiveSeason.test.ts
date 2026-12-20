import { describe, expect, it } from 'vitest';
import { isFestiveSeason } from './festiveSeason';

describe('isFestiveSeason', () => {
  it.each([
    ['the day before St Nicholas', new Date(2026, 11, 18, 23, 59), false],
    ['St Nicholas Day', new Date(2026, 11, 19, 0, 0), true],
    ['New Year Eve', new Date(2026, 11, 31, 23, 59), true],
    ['New Year', new Date(2027, 0, 1), true],
    ['Old New Year', new Date(2027, 0, 14, 23, 59), true],
    ['the day after Old New Year', new Date(2027, 0, 15, 0, 0), false],
    ['mid-summer', new Date(2026, 6, 1), false],
    ['early December', new Date(2026, 11, 1), false],
  ])('%s', (_label, date, expected) => {
    expect(isFestiveSeason(date)).toBe(expected);
  });
});
