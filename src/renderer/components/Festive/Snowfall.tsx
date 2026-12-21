import { useEffect, useRef } from 'react';
import { createSnowLoop, type SnowLoop } from '../../utils/snowLoop';

interface SnowfallProps {
  light: boolean;
  paused: boolean;
}

export function Snowfall({ light, paused }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Pausing keeps the flakes where they are; a new loop would scatter new ones
  const loopRef = useRef<SnowLoop | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }
    const loop = createSnowLoop(canvas, ctx, light);
    loopRef.current = loop;
    return () => {
      loop.dispose();
      loopRef.current = null;
    };
  }, [light]);

  // Runs after the loop above, so a new loop starts in the same commit
  useEffect(() => {
    const loop = loopRef.current;
    if (!loop || paused) {
      return;
    }
    const follow = () => {
      if (document.hidden) {
        loop.stop();
      } else {
        loop.start();
      }
    };
    follow();
    document.addEventListener('visibilitychange', follow);
    return () => {
      document.removeEventListener('visibilitychange', follow);
      loop.stop();
    };
  }, [light, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
