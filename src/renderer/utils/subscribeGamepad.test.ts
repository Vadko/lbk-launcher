import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakePad } from './gamepad.fixture';
import type { GamepadTick } from './subscribeGamepad';

interface Env {
  focused: boolean;
  hidden: boolean;
  pads: (Gamepad | null)[];
}

let env: Env;
let windowTarget: EventTarget;
let documentTarget: EventTarget;
let getGamepads: ReturnType<typeof vi.fn>;
let requestFrame: ReturnType<typeof vi.fn>;
let reportError: ReturnType<typeof vi.fn>;

const fire = (target: EventTarget, type: string) => target.dispatchEvent(new Event(type));

const connect = (pad: Gamepad) =>
  windowTarget.dispatchEvent(
    Object.assign(new Event('gamepadconnected'), { gamepad: pad })
  );

const boom = () => {
  throw new Error('boom');
};

const load = async () => (await import('./subscribeGamepad')).subscribeGamepad;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  env = { focused: true, hidden: false, pads: [fakePad()] };
  windowTarget = new EventTarget();
  documentTarget = new EventTarget();
  getGamepads = vi.fn(() => env.pads);
  requestFrame = vi.fn((callback: FrameRequestCallback) =>
    setTimeout(() => callback(performance.now()), 16)
  );
  vi.stubGlobal('window', windowTarget);
  vi.stubGlobal(
    'document',
    Object.defineProperties(documentTarget, {
      hasFocus: { value: () => env.focused },
      hidden: { get: () => env.hidden },
    })
  );
  vi.stubGlobal('navigator', { getGamepads });
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  reportError = vi.fn();
  vi.stubGlobal('reportError', reportError);
  vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) =>
    clearTimeout(id)
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('subscribeGamepad', () => {
  it('ticks at the subscribed interval on timers, not animation frames', async () => {
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 50 });

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(150);

    expect(listener).toHaveBeenCalledTimes(4);
    expect(requestFrame).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('polls at the shortest interval of all subscribers', async () => {
    const subscribe = await load();
    const slow = vi.fn();
    const fast = vi.fn();
    const stopSlow = subscribe(slow, { intervalMs: 100 });
    const stopFast = subscribe(fast, { intervalMs: 20 });

    await vi.advanceTimersByTimeAsync(0);
    fast.mockClear();
    await vi.advanceTimersByTimeAsync(100);

    expect(fast).toHaveBeenCalledTimes(5);
    stopSlow();
    stopFast();
  });

  it('ticks on animation frames while a subscriber wants them', async () => {
    const subscribe = await load();
    const unsubscribe = subscribe(vi.fn(), { intervalMs: 50, wantsFrame: () => true });

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(48);

    expect(requestFrame).toHaveBeenCalledTimes(4);
    unsubscribe();
  });

  it.each<[string, Partial<Env>]>([
    ['unfocused', { focused: false }],
    ['hidden', { hidden: true }],
  ])('never reads the pad while the window is %s', async (_case, state) => {
    Object.assign(env, state);
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 16 });

    await vi.advanceTimersByTimeAsync(2000);

    expect(getGamepads).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('stops reading the pad as soon as the window loses focus', async () => {
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 16 });
    await vi.advanceTimersByTimeAsync(0);

    env.focused = false;
    fire(windowTarget, 'blur');
    await vi.advanceTimersByTimeAsync(0);
    const reads = getGamepads.mock.calls.length;
    listener.mockClear();
    await vi.advanceTimersByTimeAsync(2000);

    expect(getGamepads).toHaveBeenCalledTimes(reads);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it.each<[string, Partial<Env>, () => void]>([
    ['focus', { focused: false }, () => fire(windowTarget, 'focus')],
    ['visibility', { hidden: true }, () => fire(documentTarget, 'visibilitychange')],
    ['a pad', { pads: [] }, () => fire(windowTarget, 'gamepadconnected')],
  ])('marks the first tick after %s comes back as resumed', async (_case, away, back) => {
    Object.assign(env, away);
    const subscribe = await load();
    const ticks: GamepadTick[] = [];
    const unsubscribe = subscribe((tick) => ticks.push(tick), { intervalMs: 16 });
    await vi.advanceTimersByTimeAsync(100);

    Object.assign(env, { focused: true, hidden: false, pads: [fakePad()] });
    back();
    await vi.advanceTimersByTimeAsync(16);

    expect(ticks.map((tick) => tick.resumed)).toEqual([true, false]);
    expect(ticks[0].dt).toBe(0);
    unsubscribe();
  });

  it('notices focus that returned without a focus event', async () => {
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 16 });
    await vi.advanceTimersByTimeAsync(0);
    env.focused = false;
    fire(windowTarget, 'blur');
    await vi.advanceTimersByTimeAsync(100);
    listener.mockClear();

    env.focused = true;
    await vi.advanceTimersByTimeAsync(500);

    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it('does not poll without a valid pad', async () => {
    env.pads = [fakePad({ id: 'Thrustmaster T.16000M', mapping: '' }), null];
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 16 });

    await vi.advanceTimersByTimeAsync(1000);

    expect(getGamepads).toHaveBeenCalledTimes(1);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('keeps no timer while unfocused when no pad was ever seen', async () => {
    env.pads = [];
    const subscribe = await load();
    const unsubscribe = subscribe(vi.fn(), { intervalMs: 100 });
    await vi.advanceTimersByTimeAsync(0);

    env.focused = false;
    fire(windowTarget, 'blur');
    await vi.advanceTimersByTimeAsync(0);

    expect(vi.getTimerCount()).toBe(0);
    unsubscribe();
  });

  it('stops polling once the last subscriber leaves', async () => {
    const subscribe = await load();
    const unsubscribe = subscribe(vi.fn(), { intervalMs: 16 });
    await vi.advanceTimersByTimeAsync(0);

    unsubscribe();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('hands every valid pad to the tick, the first one as pad', async () => {
    const first = fakePad();
    const second = fakePad({ index: 1, id: 'DualSense Wireless Controller' });
    env.pads = [first, fakePad({ index: 2, id: 'Thrustmaster T.16000M' }), second];
    const subscribe = await load();
    const ticks: GamepadTick[] = [];
    const unsubscribe = subscribe((tick) => ticks.push(tick), { intervalMs: 16 });

    await vi.advanceTimersByTimeAsync(0);

    expect(ticks[0].pad).toBe(first);
    expect(ticks[0].pads).toEqual([first, second]);
    unsubscribe();
  });

  it('rechecks focus after a pad connected while the window was in the background', async () => {
    env.pads = [];
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 16 });
    await vi.advanceTimersByTimeAsync(0);
    env.focused = false;
    fire(windowTarget, 'blur');
    await vi.advanceTimersByTimeAsync(0);

    env.pads = [fakePad()];
    connect(fakePad());
    await vi.advanceTimersByTimeAsync(100);
    env.focused = true;
    await vi.advanceTimersByTimeAsync(500);

    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it('runs the other listeners when one throws, and reports the error', async () => {
    const subscribe = await load();
    const other = vi.fn();
    const stopFailing = subscribe(boom, { intervalMs: 16 });
    const stopOther = subscribe(other, { intervalMs: 16 });

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(16);

    expect(other).toHaveBeenCalledTimes(2);
    expect(reportError).toHaveBeenCalledTimes(2);
    stopFailing();
    stopOther();
  });

  it('keeps polling when wantsFrame throws', async () => {
    const subscribe = await load();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener, { intervalMs: 16, wantsFrame: boom });

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(32);

    expect(listener).toHaveBeenCalledTimes(3);
    expect(reportError).toHaveBeenCalled();
    unsubscribe();
  });
});
