type Box = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>;

const GAP = 24;

// Where the visible page ends for a target: above any floating card in its column
export function bottomAboveCards(
  target: Box,
  cards: readonly Box[],
  bottom: number
): number {
  return cards
    .filter((card) => target.right > card.left && target.left < card.right)
    .reduce((lowest, card) => Math.min(lowest, card.top - GAP), bottom);
}
