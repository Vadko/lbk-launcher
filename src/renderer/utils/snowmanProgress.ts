import { A, pipe } from '@mobily/ts-belt';
import { z } from 'zod';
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

// Each field falls back on its own, so one bad field never wipes the others
const storedSchema = z
  .object({
    found: z.array(z.unknown()).catch([]),
    equipped: z.record(z.string(), z.unknown()).catch({}),
    lastFoundDay: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .catch(null),
  })
  .catch({ found: [], equipped: {}, lastFoundDay: null });

// Persisted data outlives renamed parts, so whatever no longer fits is dropped quietly
export function sanitizeProgress(value: unknown): SnowmanProgress {
  const stored = storedSchema.parse(value);
  const found = pipe(stored.found, A.filter(isPartId), A.uniq);
  const wornIn = (slot: SnowmanSlot): PartId | undefined => {
    const part = stored.equipped[slot];
    return isPartId(part) && slotOf(part) === slot && found.includes(part)
      ? part
      : found.find((each) => slotOf(each) === slot);
  };
  // A slot with a found part is never left empty, or a drop could repeat a found part
  const equipped = Object.fromEntries(
    A.filterMap(DRAW_ORDER, (slot) => {
      const worn = wornIn(slot);
      return worn ? ([slot, worn] as const) : undefined;
    })
  );
  return { found, equipped, lastFoundDay: stored.lastFoundDay };
}
