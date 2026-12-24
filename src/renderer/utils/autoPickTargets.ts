// What the gamepad may pick by itself: never a floating card's controls, and below stuck bars if it can
export function autoPickTargets<T extends { closest: (selector: string) => unknown }>(
  onScreen: readonly T[],
  stuckBars: readonly { contains: (el: T) => boolean }[]
): T[] {
  const page = onScreen.filter((el) => !el.closest('[data-gamepad-overlay]'));
  const belowBars = page.filter((el) => !stuckBars.some((bar) => bar.contains(el)));
  return belowBars.length > 0 ? belowBars : page;
}
