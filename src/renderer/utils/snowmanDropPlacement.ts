import type { SnowmanDropState } from '../store/useSnowmanStore';
import { DROP_SIZE, freeSpot } from './snowmanSpot';

export interface DropPlacement {
  drop: SnowmanDropState;
  root: HTMLElement;
  // Offsets within the root's scrolled content, so the drop moves with the page
  x: number;
  y: number;
}

export interface RootFrame {
  left: number;
  top: number;
  bottom: number;
  scrollTop: number;
}

export const frameOf = (root: HTMLElement): RootFrame => {
  const { left, top, bottom } = root.getBoundingClientRect();
  return { left, top, bottom, scrollTop: root.scrollTop };
};

// The visible main content area, so the gamepad reaches the drop like any page action
const findMainContent = (): HTMLElement | null =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-gamepad-main-content]'))
    .filter((element) => element.getClientRects().length > 0)
    .at(-1) ?? null;

export function placeDrop(drop: SnowmanDropState): DropPlacement | null {
  const root = findMainContent();
  if (!root) {
    return null;
  }
  const area = root.getBoundingClientRect();
  const obstacles = Array.from(
    root.querySelectorAll('[data-gamepad-action], [data-gamepad-card]'),
    (element) => element.getBoundingClientRect()
  );
  const spot = freeSpot(area, obstacles, Math.random);
  return {
    drop,
    root,
    x: spot.x - area.left,
    y: spot.y - area.top + root.scrollTop,
  };
}

export const flightTarget = (from: { x: number; y: number }) => {
  const button = document.querySelector('[data-snowman-button]')?.getBoundingClientRect();
  return button
    ? {
        x: button.left + button.width / 2 - from.x - DROP_SIZE / 2,
        y: button.top + button.height / 2 - from.y - DROP_SIZE / 2,
      }
    : { x: 0, y: -80 };
};
