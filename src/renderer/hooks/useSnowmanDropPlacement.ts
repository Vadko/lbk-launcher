import { useEffect, useState } from 'react';
import { type SnowmanDropState, useSnowmanStore } from '../store/useSnowmanStore';
import {
  type DropPlacement,
  frameOf,
  placeDrop,
  type RootFrame,
} from '../utils/snowmanDropPlacement';

// The page renders its content after the route changes; placing earlier finds the old page
const PLACE_DELAY_MS = 700;

export function useSnowmanDropPlacement(
  pending: SnowmanDropState | null,
  flying: boolean
) {
  const setPending = useSnowmanStore((state) => state.setPending);
  const [placement, setPlacement] = useState<DropPlacement | null>(null);
  const [frame, setFrame] = useState<RootFrame | null>(null);

  useEffect(() => {
    if (!pending) {
      return;
    }
    if (placement?.drop === pending) {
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
      const observer = new MutationObserver(() => {
        if (!root.isConnected) {
          observer.disconnect();
          leave();
        }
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
        resize.disconnect();
        root.removeEventListener('scroll', follow);
        window.removeEventListener('resize', follow);
      };
    }
    const timer = setTimeout(() => {
      const next = placeDrop(pending);
      setFrame(next && frameOf(next.root));
      setPlacement(next);
    }, PLACE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pending, placement, flying, setPending]);

  return pending && placement?.drop === pending && frame ? { placement, frame } : null;
}
