import { A } from '@mobily/ts-belt';
import { BULB_COLORS } from '../../utils/festiveColors';

interface GarlandProps {
  className?: string;
  paused?: boolean;
}

const SEGMENT = 220;
// Wide enough for a 4K window; the container clips the rest
const SEGMENTS = 18;
// Low enough for the bulbs to stay within the title bar
const SAG = 16;
const TOP = 2;
const HEIGHT = 46;
const BULBS_PER_SEGMENT = 4;
const TWINKLE_SECONDS = 2.6;
// Each phase twinkles as one composited layer: an opacity animation inside an SVG repaints it every frame
const PHASES = 8;

const wireY = (t: number) =>
  (1 - t) * (1 - t) * TOP + 2 * (1 - t) * t * (TOP + 2 * SAG) + t * t * TOP;

const wire = A.makeWithIndex(
  SEGMENTS,
  (i) => `Q${i * SEGMENT + SEGMENT / 2} ${TOP + 2 * SAG} ${(i + 1) * SEGMENT} ${TOP}`
).join(' ');

const bulbs = A.makeWithIndex(SEGMENTS * BULBS_PER_SEGMENT, (index) => {
  const segment = Math.floor(index / BULBS_PER_SEGMENT);
  const t = ((index % BULBS_PER_SEGMENT) + 1) / (BULBS_PER_SEGMENT + 1);
  return {
    x: segment * SEGMENT + t * SEGMENT,
    y: wireY(t),
    color: BULB_COLORS[index % BULB_COLORS.length],
    phase:
      Math.round((((index * 0.37) % TWINKLE_SECONDS) / TWINKLE_SECONDS) * PHASES) %
      PHASES,
  };
});

const bulbsByPhase = A.groupBy(bulbs, (bulb) => bulb.phase);

const phases = A.makeWithIndex(PHASES, (phase) => ({
  phase,
  delay: `${((phase / PHASES) * TWINKLE_SECONDS).toFixed(2)}s`,
  bulbs: bulbsByPhase[phase] ?? [],
}));

const SVG_PROPS = {
  width: SEGMENT * SEGMENTS,
  height: HEIGHT,
  viewBox: `0 0 ${SEGMENT * SEGMENTS} ${HEIGHT}`,
  fill: 'none',
  style: { marginLeft: (-SEGMENTS / 2) * SEGMENT },
} as const;

export function Garland({ className = '', paused = false }: GarlandProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute overflow-hidden ${paused ? 'festive-paused' : ''} ${className}`}
      style={{ height: HEIGHT }}
    >
      {/* A hook sits at the window's centre, so the wire passes above the version and the bulbs hang either side */}
      <svg {...SVG_PROPS} className="absolute top-0 left-1/2">
        <path d={`M0 ${TOP} ${wire}`} stroke="#2b2b2e" strokeWidth={2.5} />
      </svg>
      {phases.map(({ phase, delay, bulbs: phaseBulbs }) => (
        <svg
          key={phase}
          {...SVG_PROPS}
          className="garland-phase absolute top-0 left-1/2"
          style={{ ...SVG_PROPS.style, animationDelay: delay }}
        >
          {phaseBulbs.map((bulb) => (
            <g key={bulb.x}>
              <circle
                cx={bulb.x}
                cy={bulb.y + 12}
                r={13}
                fill={bulb.color}
                opacity={0.2}
              />
              <rect
                x={bulb.x - 3}
                y={bulb.y}
                width={6}
                height={5}
                rx={1}
                fill="#4a4a4f"
              />
              <ellipse cx={bulb.x} cy={bulb.y + 11} rx={5} ry={7} fill={bulb.color} />
              <ellipse
                cx={bulb.x - 1.6}
                cy={bulb.y + 8.5}
                rx={1.4}
                ry={2.4}
                fill="white"
                opacity={0.7}
              />
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}
