import { F } from '@mobily/ts-belt';

// IAB viewable display impression: half of the banner on screen for a second without a break
const VISIBLE_SHARE = 0.5;
const VIEWABLE_MS = 1000;

interface BannerViewHandlers {
  onView: () => void;
  onViewable: () => void;
}

// Each handler runs at most once; returns the stop function
export function watchBannerView(
  element: Element,
  { onView, onViewable }: BannerViewHandlers
): () => void {
  const focusChanges = new AbortController();
  const seen = { inView: false, viewed: false };

  const stop = () => {
    viewable.cancel();
    observer.disconnect();
    focusChanges.abort();
  };
  const viewable = F.makeControlledDebounce(
    () => {
      stop();
      onViewable();
    },
    { delay: VIEWABLE_MS, leading: false }
  );
  const update = () => {
    if (seen.inView && document.visibilityState === 'visible' && document.hasFocus()) {
      viewable.schedule();
    } else {
      viewable.cancel();
    }
  };
  const observer = new IntersectionObserver(
    ([entry]) => {
      seen.inView = entry.isIntersecting;
      if (seen.inView && !seen.viewed) {
        seen.viewed = true;
        onView();
      }
      update();
    },
    { threshold: VISIBLE_SHARE }
  );

  observer.observe(element);
  window.addEventListener('focus', update, { signal: focusChanges.signal });
  window.addEventListener('blur', update, { signal: focusChanges.signal });
  document.addEventListener('visibilitychange', update, { signal: focusChanges.signal });
  return stop;
}
