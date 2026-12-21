import { describe, expect, it } from 'vitest';
import { createFlake, type Flake, flakeCount, stepFlake } from './snowflakes';

const half = () => 0.5;

const flake = (overrides: Partial<Flake>): Flake => ({
  ...createFlake(1000, 800, half, false),
  sway: 0,
  phase: 0,
  ...overrides,
});

describe('flakeCount', () => {
  it.each([
    ['a small window', 800, 600, false, 40],
    ['a small window in gamepad mode', 800, 600, true, 13],
    ['a 4K window, capped', 3840, 2160, false, 140],
    ['a 4K window in gamepad mode', 3840, 2160, true, 47],
  ])('%s', (_label, width, height, light, expected) => {
    expect(flakeCount(width, height, light)).toBe(expected);
  });
});

describe('stepFlake', () => {
  it('falls by its speed', () => {
    const falling = flake({ y: 100, speed: 40 });
    stepFlake(falling, 0.5, 1000, 800, half);
    expect(falling.y).toBe(120);
  });

  it.each([
    ['respawns above the window once it leaves the bottom', { y: 815, size: 10 }, -1],
    ['stays while still inside', { y: 790, size: 10 }, 1],
  ])('%s', (_label, start, sign) => {
    const moving = flake({ ...start, speed: 10 });
    stepFlake(moving, 0.1, 1000, 800, half);
    expect(Math.sign(moving.y)).toBe(sign);
  });

  it.each([
    ['wraps from the right edge to the left', { x: 1020, size: 10 }, -10],
    ['wraps from the left edge to the right', { x: -20, size: 10 }, 1010],
  ])('%s', (_label, start, expected) => {
    const moving = flake({ ...start, y: 100, speed: 0 });
    stepFlake(moving, 0, 1000, 800, half);
    expect(moving.x).toBe(expected);
  });
});
