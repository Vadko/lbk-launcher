import { useEffect, useRef, useState } from 'react';
import { SNOW } from '../../utils/festiveColors';
import { snowCapPath } from '../../utils/snowCapPath';

interface SnowCapProps {
  seed: number;
  className?: string;
}

const HEIGHT = 30;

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
