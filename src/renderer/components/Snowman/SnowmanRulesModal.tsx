import { t } from '@/shared/i18n/i18n';
import { useSnowmanStore } from '../../store/useSnowmanStore';
import { Modal } from '../Modal/Modal';
import { Button } from '../ui/Button';

const STEPS = ['step1', 'step2', 'step3', 'step4'] as const;

export function SnowmanRulesModal() {
  const isOpen = useSnowmanStore((state) => state.isRulesOpen);
  const closeRules = useSnowmanStore((state) => state.closeRules);
  return (
    <Modal
      isOpen={isOpen}
      onClose={closeRules}
      title={t('snowman.rules.title')}
      description={t('snowman.rules.intro')}
      footer={
        <Button variant="primary" onClick={closeRules} data-gamepad-modal-item>
          {t('snowman.rules.start')}
        </Button>
      }
    >
      <ol className="flex flex-col gap-3">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3 text-sm text-text-main">
            <span className="w-6 h-6 shrink-0 rounded-full bg-color-accent text-text-dark text-xs font-bold flex items-center justify-center">
              {index + 1}
            </span>
            <span>{t(`snowman.rules.${step}`)}</span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
