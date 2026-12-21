import { describe, expect, it } from 'vitest';
import { seededRandom } from './seededRandom';

describe('seededRandom', () => {
  it.each([0, 7, 2026])('seed %d repeats its sequence and stays in [0, 1)', (seed) => {
    const first = seededRandom(seed);
    const second = seededRandom(seed);
    const values = [first(), first(), first()];
    expect([second(), second(), second()]).toEqual(values);
    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
  });
});
