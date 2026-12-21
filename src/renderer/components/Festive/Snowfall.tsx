import { useEffect, useRef } from 'react';
import { createFlake, type Flake, flakeCount, stepFlake } from '../../utils/snowflakes';
import { createSnowSprites } from '../../utils/snowSprites';

interface SnowfallProps {
  light: boolean;
  paused: boolean;
}

// A frame after a long stall (a hidden window, a blocked main thread) would teleport every flake
const MAX_STEP_SECONDS = 0.1;
// The canvas lies under every glass panel, so each frame makes them all redo their blur
const FRAME_MS = 1000 / 30;

export function Snowfall({ light, paused }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Pausing keeps the flakes where they are; restarting the effect would scatter new ones
  const loopRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }
    const sprites = createSnowSprites();
    let flakes: Flake[] = [];
    let width = 0;
    let height = 0;
    let ratio = 1;
    let frame = 0;
    let last = 0;
    const wait = { timer: 0 };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const count = flakeCount(width, height, light);
      flakes = flakes.slice(0, count);
      while (flakes.length < count) {
        flakes.push(createFlake(width, height, Math.random, false));
      }
    };

    const draw = (now: number) => {
      // Moving the window to a screen with another scale changes the ratio but not the size
      if (window.devicePixelRatio !== ratio) {
        resize();
      }
      const seconds = Math.min(MAX_STEP_SECONDS, (now - last) / 1000);
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const flake of flakes) {
        stepFlake(flake, seconds, width, height, Math.random);
        const cos = Math.cos(flake.rotation) * ratio;
        const sin = Math.sin(flake.rotation) * ratio;
        ctx.setTransform(cos, sin, -sin, cos, flake.x * ratio, flake.y * ratio);
        ctx.globalAlpha = flake.opacity;
        ctx.drawImage(
          sprites[flake.kind],
          -flake.size / 2,
          -flake.size / 2,
          flake.size,
          flake.size
        );
      }
      // A bare rAF loop keeps the compositor at the display's rate even on frames that draw nothing
      wait.timer = window.setTimeout(() => {
        frame = requestAnimationFrame(draw);
      }, FRAME_MS);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(wait.timer);
    };

    const start = () => {
      stop();
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const onVisibilityChange = () => {
      if (document.hidden || pausedRef.current) {
        stop();
      } else {
        start();
      }
    };
    loopRef.current = { start, stop };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!document.hidden && !pausedRef.current) {
      start();
    }

    return () => {
      stop();
      loopRef.current = null;
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [light]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      loopRef.current?.stop();
    } else if (!document.hidden) {
      loopRef.current?.start();
    }
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
