import { isValidGamepad } from './isValidGamepad';

export interface GamepadTick {
  // The first valid pad, which navigation follows
  pad: Gamepad;
  // Every valid pad: Steam's virtual pad can sit in front of the one in the player's hands
  pads: readonly Gamepad[];
  now: number;
  // Seconds since the previous tick, capped; 0 on a resumed tick
  dt: number;
  // First tick after focus, visibility or a pad came back: whatever is held is a baseline, not a press
  resumed: boolean;
}

interface GamepadSubscription {
  intervalMs: number;
  // Ticks on animation frames while true, for motion that has to follow the display
  wantsFrame?: (pad: Gamepad) => boolean;
}

type GamepadListener = (tick: GamepadTick) => void;

// Reads a press as soon as a frame would, without asking for frames
export const INPUT_POLL_MS = 16;
const MAX_DT_SECONDS = 0.1;
// Focus can move into an iframe (SitePage) and back without a focus event on this window
const FOCUS_RECHECK_MS = 500;

const validPads = (): Gamepad[] =>
  navigator
    .getGamepads()
    .filter((pad): pad is Gamepad => !!pad?.connected && isValidGamepad(pad));

// One reader's failure must not skip the others or stop the poll
const isolated = <T>(run: () => T, fallback: T): T => {
  try {
    return run();
  } catch (error) {
    reportError(error);
    return fallback;
  }
};

// One poll for every reader; a bare rAF loop would keep the compositor at the display's rate
function createGamepadPoller() {
  const subscriptions = new Map<GamepadListener, GamepadSubscription>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let suspended = false;
  // Without a known pad nothing waits on the focus recheck; focus and gamepadconnected wake the poll
  let hadPad = false;
  let lastTickAt = 0;

  const cancel = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = undefined;
    frame = 0;
  };

  const schedule = (pad: Gamepad) => {
    let intervalMs = Number.POSITIVE_INFINITY;
    let wantsFrame = false;
    for (const subscription of subscriptions.values()) {
      intervalMs = Math.min(intervalMs, subscription.intervalMs);
      wantsFrame =
        wantsFrame || isolated(() => subscription.wantsFrame?.(pad) ?? false, false);
    }
    if (wantsFrame) {
      frame = requestAnimationFrame(step);
    } else {
      timer = setTimeout(step, intervalMs);
    }
  };

  // The pad is never read while the window is hidden or unfocused, so a game played with it cannot reach the launcher
  function step() {
    cancel();
    if (subscriptions.size === 0) {
      return;
    }
    if (document.hidden) {
      suspended = true;
      return;
    }
    if (!document.hasFocus()) {
      suspended = true;
      if (hadPad) {
        timer = setTimeout(step, FOCUS_RECHECK_MS);
      }
      return;
    }
    const pads = validPads();
    const pad = pads[0];
    hadPad = pad !== undefined;
    if (!pad) {
      suspended = true;
      return;
    }
    const now = performance.now();
    const resumed = suspended;
    const dt = resumed ? 0 : Math.min(MAX_DT_SECONDS, (now - lastTickAt) / 1000);
    suspended = false;
    lastTickAt = now;
    schedule(pad);
    for (const listener of Array.from(subscriptions.keys())) {
      if (subscriptions.has(listener)) {
        isolated(() => listener({ pad, pads, now, dt, resumed }), undefined);
      }
    }
  }

  const wake = () => {
    cancel();
    timer = setTimeout(step, 0);
  };

  // The event carries the pad, so a background window learns it exists without reading it
  const onConnected = (event: GamepadEvent) => {
    if (isValidGamepad(event.gamepad)) {
      hadPad = true;
    }
    wake();
  };

  const listen = () => {
    window.addEventListener('focus', wake);
    window.addEventListener('blur', wake);
    window.addEventListener('gamepadconnected', onConnected);
    document.addEventListener('visibilitychange', wake);
  };

  const unlisten = () => {
    window.removeEventListener('focus', wake);
    window.removeEventListener('blur', wake);
    window.removeEventListener('gamepadconnected', onConnected);
    document.removeEventListener('visibilitychange', wake);
  };

  return (listener: GamepadListener, subscription: GamepadSubscription) => {
    if (subscriptions.size === 0) {
      lastTickAt = performance.now();
      listen();
    }
    subscriptions.set(listener, subscription);
    wake();
    return () => {
      subscriptions.delete(listener);
      if (subscriptions.size === 0) {
        cancel();
        unlisten();
      }
    };
  };
}

export const subscribeGamepad = createGamepadPoller();
