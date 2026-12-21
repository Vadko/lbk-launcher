import { ALL_PARTS, type PartId, partsOf, ROW_ORDER } from './snowmanParts';
import type { SnowmanProgress } from './snowmanProgress';

export const DROP_CHANCE = 0.2;

type Random = () => number;

const pad = (value: number) => String(value).padStart(2, '0');

export const localDay = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const pick = <T>(items: readonly T[], random: Random): T =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))];

export function pickPart(progress: SnowmanProgress, random: Random): PartId | null {
  // Balls come before their decor, or a found hat or arms would hang in the air
  const emptySlot = ROW_ORDER.find((slot) => !progress.equipped[slot]);
  if (emptySlot) {
    return pick(partsOf(emptySlot), random);
  }
  const found = new Set(progress.found);
  const left = ALL_PARTS.filter((part) => !found.has(part));
  return left.length > 0 ? pick(left, random) : null;
}

export function rollDrop(
  progress: SnowmanProgress,
  today: string,
  random: Random
): PartId | null {
  if (progress.lastFoundDay === today || random() >= DROP_CHANCE) {
    return null;
  }
  return pickPart(progress, random);
}
