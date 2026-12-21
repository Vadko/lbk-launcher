import { useEffect, useRef, useState } from 'react';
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
const START = 0;
const GROW_SECONDS = 5 * 60;
// One step every 5 s: a smooth growth would make the glass panels redo their blur every frame for 5 minutes
const GROW_STEP_SECONDS = 5;
// Five clicks clear a full drift
const SHOVEL = 0.2;
const CLEARED_SECONDS = 5 * 60;
const SHRINK_SECONDS = 0.35;
// The main content's scrollbar runs under the drift's right edge and must stay draggable
const SCROLLBAR_GAP = 20;
// A click meant for what lies under the drift reaches it; only one on bare snow shovels
const INTERACTIVE =
  'a, button, input, select, textarea, label, [role="button"], [tabindex], [data-gamepad-action], [data-gamepad-card]';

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

const growSteps = (share: number) =>
  `steps(${Math.max(1, Math.round((share * GROW_SECONDS) / GROW_STEP_SECONDS))})`;

function driftAnimation({ generation, left }: Shovel): string {
  if (generation === 0) {
    return `snow-drift-grow ${GROW_SECONDS}s ${growSteps(1)} both`;
  }
  const delay = SHRINK_SECONDS + (left === 0 ? CLEARED_SECONDS : 0);
  return `snow-drift-grow ${(1 - left) * GROW_SECONDS}s ${growSteps(1 - left)} ${delay}s both, snow-drift-shrink ${SHRINK_SECONDS}s ease-out`;
}

// Grows in the bottom-right corner over whatever lies there; clicks on bare snow shovel it away for a while
interface SnowDriftProps {
  paused: boolean;
}

export function SnowDrift({ paused }: SnowDriftProps) {
  const [shovel, setShovel] = useState<Shovel>({
    generation: 0,
    was: START,
    left: START,
  });
  const [puffs, setPuffs] = useState<Puff[]>([]);

  const hitRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const dig = (event: MouseEvent) => {
      const path = hitRef.current;
      const svg = path?.ownerSVGElement;
      if (!path || !svg) {
        return;
      }
      if (event.target instanceof Element && event.target.closest(INTERACTIVE)) {
        return;
      }
      const box = svg.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * WIDTH;
      const y = ((event.clientY - box.top) / box.height) * HEIGHT;
      if (x > WIDTH - SCROLLBAR_GAP || !path.isPointInFill(new DOMPoint(x, y))) {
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
    window.addEventListener('click', dig);
    return () => window.removeEventListener('click', dig);
  }, []);

  return (
    <>
      <svg
        key={shovel.generation}
        aria-hidden
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={`snow-drift pointer-events-none fixed right-0 bottom-0 z-40 drop-shadow-[0_-2px_6px_rgba(0,0,0,0.25)] ${paused ? 'festive-paused' : ''}`}
        style={
          {
            '--was': shovel.was,
            '--left': shovel.left,
            animation: driftAnimation(shovel),
          } as React.CSSProperties
        }
      >
        <path ref={hitRef} d={PATH} fill={SNOW} />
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
