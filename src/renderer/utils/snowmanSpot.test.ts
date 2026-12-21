import { describe, expect, it } from 'vitest';
import { DROP_SIZE, freeSpot, randomSpot } from './snowmanSpot';

const area = { left: 300, top: 40, width: 1200, height: 800 };

describe('randomSpot', () => {
  it.each([
    ['lowest random', 0],
    ['middle random', 0.5],
    ['highest random', 0.999],
  ])('%s stays inside the area with margins', (_label, r) => {
    const { x, y } = randomSpot(area, () => r);
    expect(x).toBeGreaterThanOrEqual(area.left + 24);
    expect(x + DROP_SIZE).toBeLessThanOrEqual(area.left + area.width - 24);
    expect(y).toBeGreaterThanOrEqual(area.top + 72);
    expect(y + DROP_SIZE).toBeLessThanOrEqual(area.top + area.height - 96);
  });

  it('centres the drop in an area too small for the margins', () => {
    expect(randomSpot({ left: 0, top: 0, width: 100, height: 100 }, () => 0.7)).toEqual({
      x: 18,
      y: 18,
    });
  });
});

describe('freeSpot', () => {
  const square = { left: 0, top: 0, width: 400, height: 400 };
  const overlaps = (spot: { x: number; y: number }, box: (typeof obstacles)[number]) =>
    spot.x < box.right &&
    spot.x + DROP_SIZE > box.left &&
    spot.y < box.bottom &&
    spot.y + DROP_SIZE > box.top;
  const obstacles = [{ left: 0, top: 0, right: 400, bottom: 200 }];

  it('skips spots that cover a control, so the gamepad can step onto the drop', () => {
    const values = [0, 0, 0.99, 0.99];
    const spot = freeSpot(square, obstacles, () => values.shift() ?? 0.5);
    expect(spot).not.toBeNull();
    expect(spot && overlaps(spot, obstacles[0])).toBe(false);
  });

  it('places no drop when every spot is covered, as the gamepad could not reach it', () => {
    const full = [{ left: 0, top: 0, right: 400, bottom: 400 }];
    expect(freeSpot(square, full, () => 0)).toBeNull();
  });

  it('prefers a spot in line with a control, so a straight step reaches the drop', () => {
    const big = { left: 0, top: 0, width: 1000, height: 1000 };
    const corner = [{ left: 0, top: 0, right: 150, bottom: 50 }];
    const values = [0.99, 0.99, 0, 0.99];
    expect(freeSpot(big, corner, () => values.shift() ?? 0.99)).toEqual({
      x: 24,
      y: 832,
    });
  });

  it('keeps the first spot on a page with no controls', () => {
    expect(freeSpot(square, [], () => 0.3)).toEqual(randomSpot(square, () => 0.3));
  });
});
