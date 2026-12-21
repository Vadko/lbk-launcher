import { t } from '@/shared/i18n/i18n';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { partsOf, type SnowmanSlot, slotOf } from '../../utils/snowmanParts';
import { SnowmanChip } from './SnowmanChip';

interface SnowmanSlotRowProps {
  slot: SnowmanSlot;
}

export function SnowmanSlotRow({ slot }: SnowmanSlotRowProps) {
  const parts = partsOf(slot);
  const foundCount = useSnowmanStore(
    (state) => state.found.filter((part) => slotOf(part) === slot).length
  );
  return (
    <div className="flex items-center gap-4">
      <div className="w-32 shrink-0">
        <div className="text-sm font-semibold text-white">
          {t(`snowman.slots.${slot}`)}
        </div>
        <div className="text-xs text-text-muted">
          {foundCount} / {parts.length}
        </div>
      </div>
      <div className="flex gap-3">
        {parts.map((partId) => (
          <SnowmanChip key={partId} partId={partId} />
        ))}
      </div>
    </div>
  );
}
