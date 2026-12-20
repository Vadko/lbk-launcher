import { useEffect, useRef, useState } from 'react';
import { SNOW } from '../../utils/festiveColors';
import { seededRandom } from '../../utils/seededRandom';

interface SnowCapProps {
  seed: number;
  className?: string;
}

const HEIGHT = 30;
// The element's top edge sits this far below the cap's top, so the snow rests on the border
const BASE = 12;
// One patch takes about this much width, so a narrow switcher gets one or two, not a squeezed row
const WIDTH_PER_PATCH = 110;

function snowCapPath(seed: number, width: number): string {
  const random = seededRandom(seed);
  const patches = Math.max(1, Math.min(4, Math.floor(width / WIDTH_PER_PATCH)));
  const slot = width / patches;
  let path = '';
  for (let index = 0; index < patches; index++) {
    const length = Math.max(16, Math.min(slot - 16, 50 + random() * 50));
    const x = index * slot + (slot - length) * (0.2 + random() * 0.6);
    const height = 5 + random() * 4;
    const steps = Math.max(2, Math.round(length / 18));
    let top = `M${x.toFixed(1)} ${BASE} `;
    for (let i = 0; i < steps; i++) {
      const from = x + (length * i) / steps;
      const to = x + (length * (i + 1)) / steps;
      const crest = height * Math.sin((Math.PI * (i + 0.5)) / steps) + random() * 1.5;
      const end = height * Math.sin((Math.PI * (i + 1)) / steps) * 0.85;
      top += `Q${((from + to) / 2).toFixed(1)} ${(BASE - crest * 1.5).toFixed(1)} ${to.toFixed(1)} ${(BASE - end).toFixed(1)} `;
    }
    let bottom = `L${(x + length).toFixed(1)} ${BASE + 1.5} `;
    const icicles = random() < 0.6 ? 1 : 2;
    const spots = Array.from(
      { length: icicles },
      () => x + length * (0.25 + random() * 0.5)
    );
    for (const spot of spots.sort((a, b) => b - a)) {
      const drop = 4 + random() * 6;
      bottom += `L${(spot + 2).toFixed(1)} ${BASE + 1.5} L${spot.toFixed(1)} ${(BASE + 1.5 + drop).toFixed(1)} L${(spot - 2).toFixed(1)} ${BASE + 1.5} `;
    }
    path += `${top}${bottom}L${x.toFixed(1)} ${BASE + 1.5} Z `;
  }
  return path;
}

export function SnowCap({ seed, className = '' }: SnowCapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const observer = new ResizeObserver(() => setWidth(Math.round(svg.clientWidth)));
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={svgRef}
      aria-hidden
      viewBox={`0 0 ${Math.max(width, 1)} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={`pointer-events-none absolute -top-3 h-7.5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)] ${className}`}
    >
      {width > 0 && <path d={snowCapPath(seed, width)} fill={SNOW} />}
    </svg>
  );
}
