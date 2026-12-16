/**
 * Card stride in the gamepad strip: w-36 (144px) plus a 12px gap.
 * Used by both the virtualizer (estimateSize) and gamepad navigation
 * (estimating the scroll position of a card that is not mounted yet) — must stay single.
 */
export const GAMEPAD_CARD_STRIDE = 156;

// The exact height of a collapsed row (74px plus pb-2): a wrong one makes the virtualizer mount rows inside its ResizeObserver callback, a ResizeObserver loop
export const GAME_LIST_ROW_ESTIMATE = 82;
