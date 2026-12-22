import { CANDY_RED, CANDY_RED_SHADE, SNOW } from '../../utils/festiveColors';
import {
  SANTA_HAT_BODY_PATH,
  SANTA_HAT_OUTLINE_WIDTH,
  SANTA_HAT_POMPOM,
  SANTA_HAT_SHADE_PATH,
  SANTA_HAT_TRANSFORM,
  SANTA_HAT_TRIM_PATH,
} from '../../utils/festiveLogoArt';

const OUTLINE = {
  stroke: 'var(--bg-dark)',
  strokeWidth: SANTA_HAT_OUTLINE_WIDTH,
  paintOrder: 'stroke',
} as const;

export function SantaHat() {
  return (
    <g transform={SANTA_HAT_TRANSFORM}>
      <path d={SANTA_HAT_BODY_PATH} fill={CANDY_RED} />
      <path d={SANTA_HAT_SHADE_PATH} fill={CANDY_RED_SHADE} opacity={0.55} />
      <circle {...SANTA_HAT_POMPOM} fill={SNOW} style={OUTLINE} />
      <path d={SANTA_HAT_TRIM_PATH} fill={SNOW} style={OUTLINE} />
    </g>
  );
}
