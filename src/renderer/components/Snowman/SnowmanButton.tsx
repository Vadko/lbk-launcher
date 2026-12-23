import { t } from '@/shared/i18n/i18n';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { SnowmanIcon } from '../Icons/SnowmanIcon';

interface SnowmanButtonProps {
  // The gamepad header row styles its buttons as glass tiles and reaches them by these marks
  isCompact?: boolean;
}

export function SnowmanButton({ isCompact = false }: SnowmanButtonProps) {
  const openModal = useSnowmanStore((state) => state.openModal);
  return (
    <button
      type="button"
      onClick={openModal}
      data-snowman-button
      data-nav-group={isCompact ? 'sidebar-actions' : undefined}
      data-gamepad-header-item={isCompact ? true : undefined}
      className={
        isCompact
          ? 'p-2 glass-button rounded-xl hover:bg-glass-hover transition-all duration-300'
          : 'w-8 min-w-0 h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-white/10 active:scale-95 transition-all'
      }
      title={t('snowman.open')}
      aria-label={t('snowman.open')}
    >
      <SnowmanIcon
        size={20}
        className={isCompact ? 'mx-auto text-text-muted' : undefined}
      />
    </button>
  );
}
