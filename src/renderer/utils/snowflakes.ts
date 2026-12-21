import { A, O } from '@mobily/ts-belt';

// Also the order a roll walks the weights in
const FLAKE_KINDS = ['dot', 'crystal', 'rose', 'rosePeach'] as const;

export type FlakeKind = (typeof FLAKE_KINDS)[number];

export interface Flake {
  kind: FlakeKind;
  x: number;
  y: number;
  size: number;
  speed: number;
  sway: number;
  phase: number;
  rotation: number;
  spin: number;
  opacity: number;
}

interface KindStyle {
  weight: number;
  size: [number, number];
  speed: [number, number];
  opacity: [number, number];
  spin: number;
}

const KINDS: Record<FlakeKind, KindStyle> = {
  dot: { weight: 0.62, size: [3, 7], speed: [18, 35], opacity: [0.35, 0.8], spin: 0 },
  crystal: {
    weight: 0.24,
    size: [9, 15],
    speed: [30, 50],
    opacity: [0.55, 0.9],
    spin: 0.4,
  },
  rose: { weight: 0.1, size: [13, 20], speed: [40, 60], opacity: [0.7, 0.95], spin: 0.6 },
  rosePeach: {
    weight: 0.04,
    size: [13, 20],
    speed: [40, 60],
    opacity: [0.7, 0.95],
    spin: 0.6,
  },
};

const AREA_PER_FLAKE = 12000;
const MAX_FLAKES = 140;
const WIND = 6;

const between = ([min, max]: [number, number], random: () => number) =>
  min + (max - min) * random();

// Each kind with the running total of the weights up to it
const KIND_THRESHOLDS = FLAKE_KINDS.map((kind, index) => ({
  kind,
  upTo: A.reduce(
    FLAKE_KINDS.slice(0, index + 1),
    0,
    (sum, each) => sum + KINDS[each].weight
  ),
}));

function pickKind(random: () => number): FlakeKind {
  const roll = random();
  return O.mapWithDefault(
    A.find(KIND_THRESHOLDS, ({ upTo }) => roll <= upTo),
    'dot',
    ({ kind }) => kind
  );
}

export function flakeCount(width: number, height: number, light: boolean): number {
  const count = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
  return light ? Math.round(count / 3) : count;
}

export function createFlake(
  width: number,
  height: number,
  random: () => number,
  fromTop: boolean
): Flake {
  const kind = pickKind(random);
  const style = KINDS[kind];
  const size = between(style.size, random);
  return {
    kind,
    x: random() * width,
    y: fromTop ? -size : random() * height,
    size,
    speed: between(style.speed, random),
    sway: 8 + random() * 14,
    phase: random() * Math.PI * 2,
    rotation: random() * Math.PI * 2,
    spin: (random() * 2 - 1) * style.spin,
    opacity: between(style.opacity, random),
  };
}

// Mutates in place: the loop runs every frame for up to MAX_FLAKES flakes
export function stepFlake(
  flake: Flake,
  seconds: number,
  width: number,
  height: number,
  random: () => number
): void {
  flake.phase += seconds * 0.8;
  flake.y += flake.speed * seconds;
  flake.x += (Math.sin(flake.phase) * flake.sway + WIND) * seconds;
  flake.rotation += flake.spin * seconds;
  if (flake.y - flake.size > height) {
    Object.assign(flake, createFlake(width, height, random, true));
  }
  if (flake.x > width + flake.size) {
    flake.x = -flake.size;
  } else if (flake.x < -flake.size) {
    flake.x = width + flake.size;
  }
}
