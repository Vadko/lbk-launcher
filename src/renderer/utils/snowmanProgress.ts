import { A, G } from '@mobily/ts-belt';
import {
  DRAW_ORDER,
  isPartId,
  type PartId,
  type SnowmanSlot,
  slotOf,
} from './snowmanParts';

export interface SnowmanProgress {
  found: readonly PartId[];
  equipped: Partial<Record<SnowmanSlot, PartId>>;
  lastFoundDay: string | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const field = (value: unknown, key: string): unknown =>
  G.isObject(value) ? (value as Record<string, unknown>)[key] : undefined;

// Persisted data outlives renamed parts, so whatever no longer fits is dropped quietly
export function sanitizeProgress(value: unknown): SnowmanProgress {
  const rawFound = field(value, 'found');
  const found = A.uniq((G.isArray(rawFound) ? rawFound : []).filter(isPartId));
  const rawEquipped = field(value, 'equipped');
  const equipped: Partial<Record<SnowmanSlot, PartId>> = {};
  for (const slot of DRAW_ORDER) {
    const part = field(rawEquipped, slot);
    const worn =
      isPartId(part) && slotOf(part) === slot && found.includes(part)
        ? part
        : found.find((each) => slotOf(each) === slot);
    // A slot with a found part is never left empty, or a drop could repeat a found part
    if (worn) {
      equipped[slot] = worn;
    }
  }
  const day = field(value, 'lastFoundDay');
  return {
    found,
    equipped,
    lastFoundDay: G.isString(day) && DAY.test(day) ? day : null,
  };
}
