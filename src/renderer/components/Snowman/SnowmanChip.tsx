import { useId } from 'react';
import { t } from '@/shared/i18n/i18n';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { partMarkup } from '../../utils/snowmanMarkup';
import { type PartId, slotOf } from '../../utils/snowmanParts';
import { svgIdSuffix } from '../../utils/svgIdSuffix';

interface SnowmanChipProps {
  partId: PartId;
}

export function SnowmanChip({ partId }: SnowmanChipProps) {
  const isFound = useSnowmanStore((state) => state.found.includes(partId));
  const isWorn = useSnowmanStore((state) => state.equipped[slotOf(partId)] === partId);
  const equip = useSnowmanStore((state) => state.equip);
  const suffix = svgIdSuffix(useId());
  const label = isFound ? t(`snowman.parts.${partId}`) : t('snowman.unknownPart');
  return (
    <button
      type="button"
      disabled={!isFound}
      onClick={() => equip(partId)}
      aria-pressed={isWorn}
      aria-label={label}
      title={label}
      data-gamepad-modal-item
      className={`w-16 h-16 rounded-xl border-2 bg-glass flex items-center justify-center p-1.5 transition-colors ${
        isWorn ? 'border-color-main' : 'border-transparent hover:border-white/20'
      } disabled:cursor-default`}
    >
      {isFound ? (
        <span
          className="w-full h-full [&>svg]:block"
          // The markup is built from the bundled art only, never from outside input
          dangerouslySetInnerHTML={{ __html: partMarkup(partId, suffix) }}
        />
      ) : (
        <span className="text-lg font-semibold text-text-muted">?</span>
      )}
    </button>
  );
}
