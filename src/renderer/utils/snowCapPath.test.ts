import { describe, expect, it } from 'vitest';
import { snowCapPath } from './snowCapPath';

const patchCount = (path: string) => path.match(/Z/g)?.length ?? 0;

describe('snowCapPath', () => {
  it.each([
    ['a narrow switcher', 90, 1],
    ['a mid switcher', 340, 3],
    ['a wide panel, capped', 2000, 4],
  ])('%s gets its share of patches', (_label, width, patches) => {
    expect(patchCount(snowCapPath(7, width))).toBe(patches);
  });

  it('draws the same cap for the same seed', () => {
    expect(snowCapPath(3, 300)).toBe(snowCapPath(3, 300));
  });
});
