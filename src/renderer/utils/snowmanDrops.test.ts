import { describe, expect, it } from 'vitest';
import { DROP_CHANCE, localDay, pickPart, rollDrop } from './snowmanDrops';
import { ALL_PARTS, type PartId, partsOf } from './snowmanParts';
import type { SnowmanProgress } from './snowmanProgress';

// Returns the given values in turn, then 0
const sequence = (...values: number[]) => {
  const queue = [...values];
  return () => queue.shift() ?? 0;
};

const empty: SnowmanProgress = { found: [], equipped: {}, lastFoundDay: null };

const full: SnowmanProgress = {
  found: [
    'ballBottom_plain',
    'ballMiddle_plain',
    'ballHead_plain',
    'torso_lbk',
    'arms_twigs',
    'face_classic',
    'hat_bucket',
  ],
  equipped: {
    ballBottom: 'ballBottom_plain',
    ballMiddle: 'ballMiddle_plain',
    ballHead: 'ballHead_plain',
    torso: 'torso_lbk',
    arms: 'arms_twigs',
    face: 'face_classic',
    hat: 'hat_bucket',
  },
  lastFoundDay: '2026-12-20',
};

describe('localDay', () => {
  it.each([
    ['a winter evening', new Date(2026, 11, 21, 23, 59), '2026-12-21'],
    ['just after midnight', new Date(2027, 0, 1, 0, 0), '2027-01-01'],
  ])('%s', (_label, date, expected) => {
    expect(localDay(date)).toBe(expected);
  });
});

describe('pickPart', () => {
  it('fills an empty slot first, with a variant of that slot', () => {
    const { hat: _hat, ...rest } = full.equipped;
    const progress: SnowmanProgress = {
      ...full,
      equipped: rest,
      found: full.found.filter((part) => part !== 'hat_bucket'),
    };
    expect(partsOf('hat')).toContain(pickPart(progress, sequence(0, 0.99)));
  });

  it.each([
    ['nothing found yet', empty, 'ballBottom'],
    [
      'only the bottom ball worn',
      { ...empty, found: ['ballBottom_icy'], equipped: { ballBottom: 'ballBottom_icy' } },
      'ballMiddle',
    ],
    [
      'all three balls worn',
      {
        ...empty,
        found: ['ballBottom_icy', 'ballMiddle_plain', 'ballHead_pearl'],
        equipped: {
          ballBottom: 'ballBottom_icy',
          ballMiddle: 'ballMiddle_plain',
          ballHead: 'ballHead_pearl',
        },
      },
      'hat',
    ],
  ] as const)(
    '%s: fills the slots in the modal row order, so nothing hangs in the air',
    (_label, progress, slot) => {
      for (const r of [0, 0.5, 0.99]) {
        expect(partsOf(slot)).toContain(pickPart(progress, sequence(r, r)));
      }
    }
  );

  it('once full, picks only parts not found yet', () => {
    const found = new Set<PartId>(full.found);
    for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
      const part = pickPart(full, sequence(r));
      expect(part).not.toBeNull();
      expect(found.has(part as PartId)).toBe(false);
    }
  });

  it('gives nothing once all 35 are found', () => {
    expect(pickPart({ ...full, found: ALL_PARTS }, sequence(0.5))).toBeNull();
  });
});

describe('rollDrop', () => {
  it.each([
    ['already found today', { ...full, lastFoundDay: '2026-12-21' }, sequence(0), null],
    ['the chance misses', full, sequence(DROP_CHANCE), null],
    ['the chance hits', full, sequence(DROP_CHANCE - 0.01, 0), 'ballBottom_sparkly'],
    ['found yesterday', full, sequence(0, 0), 'ballBottom_sparkly'],
    ['everything found', { ...full, found: ALL_PARTS }, sequence(0, 0), null],
  ])('%s', (_label, progress, random, expected) => {
    expect(rollDrop(progress, '2026-12-21', random)).toBe(expected);
  });
});
