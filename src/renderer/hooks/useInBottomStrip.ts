import { useEffect, useState } from 'react';

// Whether the element is on screen within `height` pixels of the window's bottom edge
export function useInBottomStrip(element: HTMLElement | null, height: number): boolean {
  // Until the first measurement the element counts as inside, so nothing flashes over it
  const [inStrip, setInStrip] = useState(true);

  useEffect(() => {
    if (!element) {
      return;
    }
    const watched: { observer: IntersectionObserver | null } = { observer: null };
    const watch = () => {
      watched.observer?.disconnect();
      const above = Math.max(0, window.innerHeight - height);
      watched.observer = new IntersectionObserver(
        (entries) => setInStrip(entries.at(-1)?.isIntersecting ?? false),
        { rootMargin: `-${above}px 0px 0px 0px` }
      );
      watched.observer.observe(element);
    };
    watch();
    window.addEventListener('resize', watch);
    return () => {
      window.removeEventListener('resize', watch);
      watched.observer?.disconnect();
    };
  }, [element, height]);

  return element !== null && inStrip;
}
