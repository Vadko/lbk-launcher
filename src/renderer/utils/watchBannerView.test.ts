import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { watchBannerView } from './watchBannerView';

const page = { visible: true, focused: true };
const onView = vi.fn();
const onViewable = vi.fn();
const disconnect = vi.fn();
// Puts a share of the banner on screen
let scroll: (share: number) => void;

// Like Chromium, it reports an intersection only from the threshold on, and nothing before observe()
class FakeObserver {
  disconnect = disconnect;
  constructor(
    private report: (entries: { isIntersecting: boolean }[]) => void,
    private options: { threshold: number }
  ) {}
  observe() {
    scroll = (share) =>
      this.report([{ isIntersecting: share >= this.options.threshold }]);
  }
}

function changePage(next: Partial<typeof page>) {
  Object.assign(page, next);
  if (next.focused !== undefined) {
    window.dispatchEvent(new Event(next.focused ? 'focus' : 'blur'));
  }
  if (next.visible !== undefined) {
    document.dispatchEvent(new Event('visibilitychange'));
  }
}

const watch = () => watchBannerView({} as Element, { onView, onViewable });

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  Object.assign(page, { visible: true, focused: true });
  scroll = () => undefined;
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal(
    'document',
    Object.defineProperty(
      Object.assign(new EventTarget(), { hasFocus: () => page.focused }),
      'visibilityState',
      { get: () => (page.visible ? 'visible' : 'hidden') }
    )
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('watchBannerView', () => {
  it('reports a view at once and a viewable one after a full second', () => {
    watch();
    scroll(0.5);
    expect(onView).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(999);
    expect(onViewable).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onViewable).toHaveBeenCalledTimes(1);
  });

  it.each<[string, () => void, () => void]>([
    ['the banner scrolls away', () => scroll(0), () => scroll(0.5)],
    [
      'the window loses focus',
      () => changePage({ focused: false }),
      () => changePage({ focused: true }),
    ],
    [
      'the window is hidden',
      () => changePage({ visible: false }),
      () => changePage({ visible: true }),
    ],
  ])('starts the second over when %s', (_case, leave, comeBack) => {
    watch();
    scroll(0.5);
    vi.advanceTimersByTime(900);
    leave();
    vi.advanceTimersByTime(5000);
    expect(onViewable).not.toHaveBeenCalled();

    comeBack();
    vi.advanceTimersByTime(999);
    expect(onViewable).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onViewable).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledTimes(1);
  });

  it('reports nothing for a banner that never got half on screen', () => {
    watch();
    scroll(0.49);
    vi.advanceTimersByTime(5000);

    expect(onView).not.toHaveBeenCalled();
    expect(onViewable).not.toHaveBeenCalled();
  });

  it('stops with the banner', () => {
    const stop = watch();
    scroll(0.5);
    stop();
    changePage({ focused: true });
    vi.advanceTimersByTime(5000);

    expect(disconnect).toHaveBeenCalled();
    expect(onViewable).not.toHaveBeenCalled();
  });
});
