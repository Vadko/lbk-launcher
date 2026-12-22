import { t } from '@/shared/i18n/i18n';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { ALL_PARTS, ROW_ORDER } from '../../utils/snowmanParts';
import { Modal } from '../Modal/Modal';
import { Button } from '../ui/Button';
import { SnowmanSaveButton } from './SnowmanSaveButton';
import { SnowmanScene } from './SnowmanScene';
import { SnowmanSlotRow } from './SnowmanSlotRow';

export function SnowmanModal() {
  const isOpen = useSnowmanStore((state) => state.isOpen);
  const closeModal = useSnowmanStore((state) => state.closeModal);
  const openRules = useSnowmanStore((state) => state.openRules);
  const foundCount = useSnowmanStore((state) => state.found.length);
  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      title={t('snowman.title')}
      description={t('snowman.description', {
        found: foundCount,
        total: ALL_PARTS.length,
      })}
      classNames="max-w-[1032px]!"
    >
      <div className="flex gap-8">
        <div className="w-[440px] shrink-0 flex flex-col gap-4">
          <SnowmanScene />
          <SnowmanSaveButton />
        </div>
        <div className="flex-1 flex flex-col gap-3">
          {ROW_ORDER.map((slot) => (
            <SnowmanSlotRow key={slot} slot={slot} />
          ))}
          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-text-muted">{t('snowman.hint')}</p>
            <Button
              variant="secondary"
              onClick={openRules}
              data-gamepad-modal-item
              className="shrink-0 whitespace-nowrap"
            >
              {t('snowman.rulesButton')}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
