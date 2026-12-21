import { describe, expect, it } from 'vitest';
import {
  ALL_PARTS,
  DRAW_ORDER,
  isPartId,
  partsOf,
  ROW_ORDER,
  slotOf,
} from './snowmanParts';

describe('snowman parts', () => {
  it('has 35 unique parts', () => {
    expect(new Set(ALL_PARTS).size).toBe(35);
  });

  it.each(DRAW_ORDER)('%s has 5 variants', (slot) => {
    expect(partsOf(slot)).toHaveLength(5);
  });

  it('lists every slot once in both orders', () => {
    expect([...ROW_ORDER].sort()).toEqual([...DRAW_ORDER].sort());
  });

  it.each([
    ['ballBottom_pearl', 'ballBottom'],
    ['arms_frost', 'arms'],
    ['hat_tophat', 'hat'],
  ] as const)('slotOf(%s) is %s', (partId, slot) => {
    expect(slotOf(partId)).toBe(slot);
  });

  it.each([
    ['a known part', 'face_wink', true],
    ['a removed variant', 'arms_broom', false],
    ['an unknown slot', 'legs_plain', false],
    ['a number', 7, false],
    ['null', null, false],
  ])('isPartId: %s', (_label, value, expected) => {
    expect(isPartId(value)).toBe(expected);
  });
});
