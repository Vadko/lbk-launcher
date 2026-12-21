import { F } from '@mobily/ts-belt';
import { useEffect, useState } from 'react';
import { type SnowmanDropState, useSnowmanStore } from '../store/useSnowmanStore';
import { useStore } from '../store/useStore';
import {
  type DropPlacement,
  frameOf,
  isDropCovered,
  placeDrop,
  type RootFrame,
} from '../utils/snowmanDropPlacement';

// The page renders its content after the route changes; placing earlier finds the old page
const PLACE_DELAY_MS = 700;
const RECHECK_MS = 300;

export function useSnowmanDropPlacement(
  pending: SnowmanDropState | null,
  flying: boolean
) {
  const setPending = useSnowmanStore((state) => state.setPending);
  // The home sections render only once the startup sync is done
  const catalogReady = useStore(
    (state) => state.syncStatus === 'ready' || state.syncStatus === 'error'
  );
  const [placement, setPlacement] = useState<DropPlacement | null>(null);
  const [frame, setFrame] = useState<RootFrame | null>(null);

  const isPlaced = pending !== null && placement?.drop === pending;

  useEffect(() => {
    if (!pending || isPlaced || !catalogReady) {
      return;
    }
    const timer = setTimeout(() => {
      const next = placeDrop(pending);
      setFrame(next && frameOf(next.root));
      setPlacement(next);
    }, PLACE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pending, isPlaced, catalogReady]);

  useEffect(() => {
    if (!pending || !placement || placement.drop !== pending) {
      return;
    }
    const { root } = placement;
    // Switching to gamepad mode remounts the page, so its old root leaves the document
    const leave = () => {
      if (flying) {
        setPending(null);
      } else {
        setPlacement(null);
      }
    };
    if (!root.isConnected) {
      leave();
      return;
    }
    const recheck = F.makeControlledDebounce(
      () => {
        if (!flying && isDropCovered(placement)) {
          setPlacement(placeDrop(pending));
        }
      },
      { delay: RECHECK_MS, leading: false }
    );
    const observer = new MutationObserver(() => {
      if (!root.isConnected) {
        observer.disconnect();
        recheck.cancel();
        leave();
        return;
      }
      recheck.schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    // The root scrolls, and moves when the gamepad games strip folds or unfolds
    const follow = () => setFrame(frameOf(root));
    const resize = new ResizeObserver(follow);
    resize.observe(root);
    root.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow);
    return () => {
      observer.disconnect();
      recheck.cancel();
      resize.disconnect();
      root.removeEventListener('scroll', follow);
      window.removeEventListener('resize', follow);
    };
  }, [pending, placement, flying, setPending]);

  return isPlaced && placement && frame ? { placement, frame } : null;
}
