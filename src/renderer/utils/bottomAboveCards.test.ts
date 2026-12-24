import { describe, expect, it } from 'vitest';
import { bottomAboveCards } from './bottomAboveCards';

const box = (left: number, right: number, top = 0, bottom = 0) => ({
  left,
  right,
  top,
  bottom,
});

const card = box(900, 1220, 400, 700);

describe('bottomAboveCards', () => {
  it.each([
    ['no card', box(900, 1200), [], 704],
    ['a card in another column', box(100, 800), [card], 704],
    ['a card over the target', box(1000, 1200), [card], 376],
    ['a card over a part of a wide target', box(100, 1000), [card], 376],
    ['a card below the page end', box(1000, 1200), [box(900, 1220, 800, 900)], 704],
  ])('ends the page with %s', (_, target, cards, expected) => {
    expect(bottomAboveCards(target, cards, 704)).toBe(expected);
  });
});
