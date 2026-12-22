import { A } from '@mobily/ts-belt';
import { createFlake, type Flake, flakeCount, stepFlake } from './snowflakes';
import { createSnowSprites } from './snowSprites';

// A frame after a long stall (a hidden window, a blocked main thread) would teleport every flake
const MAX_STEP_SECONDS = 0.1;
// The canvas lies under every glass panel, so each frame makes them all redo their blur
const FRAME_MS = 1000 / 30;

export interface SnowLoop {
  start: () => void;
  stop: () => void;
  dispose: () => void;
}

export function createSnowLoop(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  light: boolean
): SnowLoop {
  const sprites = createSnowSprites();
  const state = {
    flakes: [] as Flake[],
    width: 0,
    height: 0,
    ratio: 1,
    last: 0,
    frame: 0,
    timer: 0,
  };

  const resize = () => {
    state.width = canvas.clientWidth;
    state.height = canvas.clientHeight;
    state.ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(state.width * state.ratio);
    canvas.height = Math.round(state.height * state.ratio);
    const count = flakeCount(state.width, state.height, light);
    const missing = Math.max(0, count - state.flakes.length);
    state.flakes = [
      ...state.flakes.slice(0, count),
      ...A.makeWithIndex(missing, () =>
        createFlake(state.width, state.height, Math.random, false)
      ),
    ];
  };

  const draw = (now: number) => {
    // Moving the window to a screen with another scale changes the ratio but not the size
    if (window.devicePixelRatio !== state.ratio) {
      resize();
    }
    const { width, height, ratio } = state;
    const seconds = Math.min(MAX_STEP_SECONDS, (now - state.last) / 1000);
    state.last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const flake of state.flakes) {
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
    state.timer = window.setTimeout(() => {
      state.frame = requestAnimationFrame(draw);
    }, FRAME_MS);
  };

  const stop = () => {
    cancelAnimationFrame(state.frame);
    clearTimeout(state.timer);
  };

  const start = () => {
    stop();
    state.last = performance.now();
    state.frame = requestAnimationFrame(draw);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    start,
    stop,
    dispose: () => {
      stop();
      observer.disconnect();
    },
  };
}
