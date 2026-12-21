import type { SnowmanDropState } from '../store/useSnowmanStore';
import { covers, DROP_SIZE, freeSpot, type Obstacle } from './snowmanSpot';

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
  // The game page's sticky actions bar, which the drop must not float over
  bars: readonly Obstacle[];
}

export const frameOf = (root: HTMLElement): RootFrame => {
  const { left, top, bottom } = root.getBoundingClientRect();
  const bars = Array.from(root.querySelectorAll('[data-gamepad-sticky]'), (bar) =>
    bar.getBoundingClientRect()
  );
  return { left, top, bottom, scrollTop: root.scrollTop, bars };
};

// The visible main content area, so the gamepad reaches the drop like any page action
const findMainContent = (): HTMLElement | null =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-gamepad-main-content]'))
    .filter((element) => element.getClientRects().length > 0)
    .at(-1) ?? null;

// The drop itself is a gamepad action inside the same root; the sticky bar is avoided whole, not only its buttons
const obstaclesOf = (root: HTMLElement): DOMRect[] =>
  Array.from(
    root.querySelectorAll(
      ':is([data-gamepad-action], [data-gamepad-card], [data-gamepad-sticky]):not([data-snowman-drop])'
    ),
    (element) => element.getBoundingClientRect()
  );

// Content rendered after the drop was placed (a sync finishing, a slow game page) can land under it
export function isDropCovered({ root, x, y }: DropPlacement): boolean {
  const area = root.getBoundingClientRect();
  const spot = { x: area.left + x, y: area.top + y - root.scrollTop };
  return obstaclesOf(root).some((box) => covers(spot, box));
}

export function placeDrop(drop: SnowmanDropState): DropPlacement | null {
  const root = findMainContent();
  if (!root) {
    return null;
  }
  const area = root.getBoundingClientRect();
  const spot = freeSpot(area, obstaclesOf(root), Math.random);
  if (!spot) {
    return null;
  }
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
