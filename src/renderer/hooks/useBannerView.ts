import { useEffect, useEffectEvent } from 'react';
import { watchBannerView } from '../utils/watchBannerView';

interface BannerViewOptions {
  // One shown banner: a new key counts anew, and nothing counts while it is null
  viewKey: string | null;
  onView: () => void;
  onViewable: () => void;
}

export function useBannerView(
  elementRef: React.RefObject<Element | null>,
  { viewKey, onView, onViewable }: BannerViewOptions
): void {
  const handleView = useEffectEvent(onView);
  const handleViewable = useEffectEvent(onViewable);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || viewKey === null) {
      return;
    }
    return watchBannerView(element, {
      onView: () => handleView(),
      onViewable: () => handleViewable(),
    });
  }, [elementRef, viewKey]);
}
