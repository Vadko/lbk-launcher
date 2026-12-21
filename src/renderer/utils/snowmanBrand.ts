import { CANDY_RED, CANDY_RED_SHADE, PEACH, SNOW } from './festiveColors';
import {
  CANDY_STRIPES,
  SANTA_HAT_BODY_PATH,
  SANTA_HAT_OUTLINE_WIDTH,
  SANTA_HAT_POMPOM,
  SANTA_HAT_SHADE_PATH,
  SANTA_HAT_TRANSFORM,
  SANTA_HAT_TRIM_PATH,
} from './festiveLogoArt';
import {
  LOGO_ARROW_ACCENT_PATH,
  LOGO_ARROW_MAIN_PATH,
  LOGO_B_PATH,
  LOGO_L_PATH,
} from './lbkLogoArt';
import { SCENE_BRAND_TEXT } from './snowmanArt';

// A standalone picture cannot read the page's CSS variables, so the theme colours are spelled out
const ARROW_MAIN = '#A8CF96';
const SKY_TOP = '#14202B';

// The logo's 512 frame placed in the scene's top left corner
const LOGO_FRAME = 'translate(23.14 20) scale(0.1143)';
// The word sits one small gap after the arrows
const TEXT_SHIFT = 'translate(-13 0)';

const stripes = `<linearGradient id="candy" gradientUnits="userSpaceOnUse" x1="${CANDY_STRIPES.x1}" y1="${CANDY_STRIPES.y1}" x2="${CANDY_STRIPES.x2}" y2="${CANDY_STRIPES.y2}" spreadMethod="repeat"><stop offset="0" stop-color="${CANDY_RED}"/><stop offset="${CANDY_STRIPES.edge}" stop-color="${CANDY_RED}"/><stop offset="${CANDY_STRIPES.edge}" stop-color="white"/><stop offset="1" stop-color="white"/></linearGradient>`;

const outline = `stroke="${SKY_TOP}" stroke-width="${SANTA_HAT_OUTLINE_WIDTH}" paint-order="stroke"`;

const hat = `<g transform="${SANTA_HAT_TRANSFORM}"><path d="${SANTA_HAT_BODY_PATH}" fill="${CANDY_RED}"/><path d="${SANTA_HAT_SHADE_PATH}" fill="${CANDY_RED_SHADE}" opacity="0.55"/><circle cx="${SANTA_HAT_POMPOM.cx}" cy="${SANTA_HAT_POMPOM.cy}" r="${SANTA_HAT_POMPOM.r}" fill="${SNOW}" ${outline}/><path d="${SANTA_HAT_TRIM_PATH}" fill="${SNOW}" ${outline}/></g>`;

// The sidebar's festive logo, drawn still, then the word
export const SCENE_BRAND = `<defs>${stripes}</defs><g transform="${LOGO_FRAME}"><path d="${LOGO_L_PATH}" fill="url(#candy)"/><path d="${LOGO_B_PATH}" fill="white"/>${hat}<path d="${LOGO_ARROW_MAIN_PATH}" fill="${ARROW_MAIN}"/><path d="${LOGO_ARROW_ACCENT_PATH}" fill="${PEACH}"/></g><g transform="${TEXT_SHIFT}">${SCENE_BRAND_TEXT}</g>`;
