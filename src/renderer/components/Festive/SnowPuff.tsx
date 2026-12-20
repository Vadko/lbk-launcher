import { SNOW } from '../../utils/festiveColors';
import { seededRandom } from '../../utils/seededRandom';

interface SnowPuffProps {
  x: number;
  y: number;
  seed: number;
  onDone: () => void;
}

const FLAKES = 14;

export function SnowPuff({ x, y, seed, onDone }: SnowPuffProps) {
  const random = seededRandom(seed);
  const flakes = Array.from({ length: FLAKES }, (_, index) => {
    const angle = Math.PI * (1.05 + random() * 0.9);
    const distance = 30 + random() * 60;
    return {
      index,
      size: 3 + random() * 5,
      dx: `${(Math.cos(angle) * distance).toFixed(1)}px`,
      dy: `${(Math.sin(angle) * distance).toFixed(1)}px`,
    };
  });

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed z-50"
      style={{ left: x, top: y }}
      onAnimationEnd={onDone}
    >
      {flakes.map((flake) => (
        <span
          key={flake.index}
          className="snow-puff-flake absolute rounded-full"
          style={
            {
              width: flake.size,
              height: flake.size,
              background: SNOW,
              '--dx': flake.dx,
              '--dy': flake.dy,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
