import { A, pipe } from '@mobily/ts-belt';
import { seededRandom } from './seededRandom';

// The element's top edge sits this far below the cap's top, so the snow rests on the border
const BASE = 12;
const EDGE = BASE + 1.5;
// One patch takes about this much width, so a narrow switcher gets one or two, not a squeezed row
const WIDTH_PER_PATCH = 110;
const MAX_PATCHES = 4;

const fixed = (value: number) => value.toFixed(1);

function patchPath(x: number, length: number, random: () => number): string {
  const height = 5 + random() * 4;
  const steps = Math.max(2, Math.round(length / 18));
  const crests = A.makeWithIndex(steps, (step) => {
    const from = x + (length * step) / steps;
    const to = x + (length * (step + 1)) / steps;
    const crest = height * Math.sin((Math.PI * (step + 0.5)) / steps) + random() * 1.5;
    const end = height * Math.sin((Math.PI * (step + 1)) / steps) * 0.85;
    return `Q${fixed((from + to) / 2)} ${fixed(BASE - crest * 1.5)} ${fixed(to)} ${fixed(BASE - end)}`;
  });
  const icicles = pipe(
    A.makeWithIndex(random() < 0.6 ? 1 : 2, () => x + length * (0.25 + random() * 0.5)),
    A.sort((a, b) => b - a),
    A.map((spot) => {
      const drop = 4 + random() * 6;
      return `L${fixed(spot + 2)} ${EDGE} L${fixed(spot)} ${fixed(EDGE + drop)} L${fixed(spot - 2)} ${EDGE}`;
    })
  );
  return [
    `M${fixed(x)} ${BASE}`,
    ...crests,
    `L${fixed(x + length)} ${EDGE}`,
    ...icicles,
    `L${fixed(x)} ${EDGE} Z`,
  ].join(' ');
}

export function snowCapPath(seed: number, width: number): string {
  const random = seededRandom(seed);
  const patches = Math.max(1, Math.min(MAX_PATCHES, Math.floor(width / WIDTH_PER_PATCH)));
  const slot = width / patches;
  return A.makeWithIndex(patches, (index) => {
    const length = Math.max(16, Math.min(slot - 16, 50 + random() * 50));
    const x = index * slot + (slot - length) * (0.2 + random() * 0.6);
    return patchPath(x, length, random);
  }).join(' ');
}
