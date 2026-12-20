import { useState } from 'react';
import { SNOW } from '../../utils/festiveColors';
import { seededRandom } from '../../utils/seededRandom';
import { SnowPuff } from './SnowPuff';

interface Shovel {
  generation: number;
  // The drift's scale when it was clicked, and the scale the click leaves it at
  was: number;
  left: number;
}

interface Puff {
  id: number;
  x: number;
  y: number;
}

const WIDTH = 340;
const HEIGHT = 70;
const START = 1;
const GROW_SECONDS = 5 * 60;
// Five clicks clear a full drift
const SHOVEL = 0.2;
const CLEARED_SECONDS = 5 * 60;
const SHRINK_SECONDS = 0.35;
// The main content's scrollbar runs under the drift's right edge and must stay draggable
const SCROLLBAR_GAP = 20;

function driftPath(seed: number): string {
  const random = seededRandom(seed);
  const steps = 14;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const rise = 56 * (1 - t) ** 1.4 + (i > 0 && i < steps ? random() * 5 : 0);
    return [WIDTH * (1 - t), HEIGHT - rise] as const;
  });
  let path = `M${points[0][0]} ${HEIGHT} L${points[0][0]} ${points[0][1].toFixed(1)} `;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    path += `Q${((x0 + x1) / 2).toFixed(1)} ${(Math.min(y0, y1) - 3).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} `;
  }
  return `${path}Z`;
}

const PATH = driftPath(8);

function driftAnimation({ generation, left }: Shovel): string {
  if (generation === 0) {
    return `snow-drift-grow ${GROW_SECONDS}s linear both`;
  }
  const delay = SHRINK_SECONDS + (left === 0 ? CLEARED_SECONDS : 0);
  return `snow-drift-grow ${(1 - left) * GROW_SECONDS}s linear ${delay}s both, snow-drift-shrink ${SHRINK_SECONDS}s ease-out`;
}

// Grows in the bottom-right corner over whatever lies there; clicks shovel it away for a while
export function SnowDrift() {
  const [shovel, setShovel] = useState<Shovel>({
    generation: 0,
    was: START,
    left: START,
  });
  const [puffs, setPuffs] = useState<Puff[]>([]);

  const dig = (event: React.MouseEvent<SVGPathElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) {
      return;
    }
    const was = new DOMMatrixReadOnly(getComputedStyle(svg).transform).d;
    const left = was - SHOVEL < 0.05 ? 0 : was - SHOVEL;
    setShovel((current) => ({ generation: current.generation + 1, was, left }));
    setPuffs((current) => [
      ...current,
      { id: event.timeStamp, x: event.clientX, y: event.clientY },
    ]);
  };

  return (
    <>
      <svg
        key={shovel.generation}
        aria-hidden
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="snow-drift pointer-events-none fixed right-0 bottom-0 z-40 drop-shadow-[0_-2px_6px_rgba(0,0,0,0.25)]"
        style={
          {
            '--was': shovel.was,
            '--left': shovel.left,
            animation: driftAnimation(shovel),
          } as React.CSSProperties
        }
      >
        <path d={PATH} fill={SNOW} />
        <path
          d={PATH}
          fill="transparent"
          className="pointer-events-auto cursor-pointer"
          style={{ clipPath: `inset(0 ${SCROLLBAR_GAP}px 0 0)` }}
          onClick={dig}
        />
      </svg>
      {puffs.map((puff) => (
        <SnowPuff
          key={puff.id}
          x={puff.x}
          y={puff.y}
          seed={Math.round(puff.id)}
          onDone={() => setPuffs((current) => current.filter((p) => p.id !== puff.id))}
        />
      ))}
    </>
  );
}
