import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSnowmanStore } from '../store/useSnowmanStore';
import { localDay, rollDrop } from '../utils/snowmanDrops';

// Keyed on the path: a search-param replace (a review link clearing itself) is not a page open
export function useSnowmanDrops(enabled: boolean) {
  const { pathname } = useLocation();
  useEffect(() => {
    const store = useSnowmanStore.getState();
    const partId = enabled ? rollDrop(store, localDay(new Date()), Math.random) : null;
    store.setPending(partId ? { partId, path: pathname } : null);
  }, [enabled, pathname]);
}
