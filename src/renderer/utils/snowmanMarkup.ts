import { A, O, pipe } from '@mobily/ts-belt';
import { NIGHT_SKY, NIGHT_SKY_LOW } from './festiveColors';
import {
  PART_ART,
  SCENE_BACKDROP,
  SCENE_HEIGHT,
  SCENE_SNOWMAN_TRANSFORM,
  SCENE_WIDTH,
} from './snowmanArt';
import { SCENE_BRAND } from './snowmanBrand';
import {
  DRAW_ORDER,
  isBallSlot,
  type PartId,
  type SnowmanSlot,
  slotOf,
} from './snowmanParts';

// Exported art may link through xlink:href, which a standalone SVG image must declare
const SVG_NS =
  'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';

// The Figma scene paints its night sky as the frame's own fill, which the layer export leaves out
const SCENE_SKY = `<defs><linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${NIGHT_SKY}"/><stop offset="1" stop-color="${NIGHT_SKY_LOW}"/></linearGradient></defs><rect width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}" fill="url(#scene-sky)"/>`;

// A chip shows a face, torso decor or arms on a plain ball, or it reads as floating bits
const CHIP_GHOST: Partial<Record<SnowmanSlot, PartId>> = {
  face: 'ballHead_plain',
  torso: 'ballMiddle_plain',
  arms: 'ballMiddle_plain',
};

// The same art may be on screen several times at once; a shared gradient id would resolve to one copy only
export const withIdSuffix = (svg: string, suffix: string): string =>
  svg
    .replace(/id="([^"]+)"/g, (_match, id: string) => `id="${id}-${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, (_match, id: string) => `url(#${id}-${suffix})`)
    .replace(/href="#([^"]+)"/g, (_match, id: string) => `href="#${id}-${suffix}"`);

// Balls share one scale, wide enough for the bottom ball and its shadow, so the chips show their real sizes
const BALL_CHIP_SIDE = 150;

const chipBox = (partId: PartId): readonly [number, number, number, number] => {
  const box = PART_ART[partId].box;
  if (!isBallSlot(slotOf(partId))) {
    return box;
  }
  const [x, y, w, h] = box;
  const at = (start: number, length: number) =>
    Math.round((start + length / 2 - BALL_CHIP_SIDE / 2) * 10) / 10;
  return [at(x, w), at(y, h), BALL_CHIP_SIDE, BALL_CHIP_SIDE];
};

export function partMarkup(partId: PartId, suffix: string): string {
  const ghost = CHIP_GHOST[slotOf(partId)];
  const body = (ghost ? PART_ART[ghost].svg : '') + PART_ART[partId].svg;
  const [x, y, w, h] = chipBox(partId);
  return withIdSuffix(
    `<svg ${SVG_NS} viewBox="${x} ${y} ${w} ${h}" width="100%" height="100%">${body}</svg>`,
    suffix
  );
}

export function sceneMarkup(
  equipped: Partial<Record<SnowmanSlot, PartId>>,
  suffix: string,
  scale = 1
): string {
  const parts = pipe(
    DRAW_ORDER,
    A.filterMap((slot) => O.fromNullable(equipped[slot])),
    A.map((part) => PART_ART[part].svg),
    A.join('')
  );
  const size = `width="${SCENE_WIDTH * scale}" height="${SCENE_HEIGHT * scale}"`;
  return withIdSuffix(
    `<svg ${SVG_NS} viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}" ${size}>${SCENE_SKY}${SCENE_BACKDROP}<g transform="${SCENE_SNOWMAN_TRANSFORM}">${parts}</g>${SCENE_BRAND}</svg>`,
    suffix
  );
}
