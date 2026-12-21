import { A, D, G, pipe } from '@mobily/ts-belt';

const BALLS = ['plain', 'sparkly', 'icy', 'fluffy', 'pearl'] as const;

const SNOWMAN_VARIANTS = {
  ballBottom: BALLS,
  ballMiddle: BALLS,
  ballHead: BALLS,
  torso: ['lbk', 'by', 'vyshyv', 'bow', 'garland'],
  arms: ['twigs', 'spruce', 'mittens', 'wave', 'frost'],
  face: ['classic', 'buttons', 'wink', 'sleepy', 'stars'],
  hat: ['bucket', 'santa', 'beanie', 'tophat', 'wreath'],
} as const;

export type SnowmanSlot = keyof typeof SNOWMAN_VARIANTS;

export type PartId = {
  [S in SnowmanSlot]: `${S}_${(typeof SNOWMAN_VARIANTS)[S][number]}`;
}[SnowmanSlot];

// Ranks rather than lists, so a slot missing from an order is a compile error
const ordered = (rank: Record<SnowmanSlot, number>): readonly SnowmanSlot[] =>
  pipe(
    D.keys(rank),
    A.sortBy((slot) => rank[slot])
  );

// Bottom layer first: the head sits over the middle ball and under the torso decor
export const DRAW_ORDER = ordered({
  ballBottom: 0,
  ballMiddle: 1,
  ballHead: 2,
  torso: 3,
  arms: 4,
  face: 5,
  hat: 6,
});

export const ROW_ORDER = ordered({
  ballBottom: 0,
  ballMiddle: 1,
  ballHead: 2,
  hat: 3,
  face: 4,
  arms: 5,
  torso: 6,
});

export const isBallSlot = (slot: SnowmanSlot): boolean =>
  SNOWMAN_VARIANTS[slot] === BALLS;

export const partsOf = (slot: SnowmanSlot): PartId[] =>
  SNOWMAN_VARIANTS[slot].map((variant) => `${slot}_${variant}` as PartId);

export const ALL_PARTS: readonly PartId[] = DRAW_ORDER.flatMap(partsOf);

const KNOWN = new Set<string>(ALL_PARTS);

export const isPartId = (value: unknown): value is PartId =>
  G.isString(value) && KNOWN.has(value);

export const slotOf = (partId: PartId): SnowmanSlot =>
  partId.slice(0, partId.indexOf('_')) as SnowmanSlot;
