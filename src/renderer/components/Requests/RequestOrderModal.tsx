import { useId, useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { Modal } from '../Modal/Modal';
import { Button } from '../ui/Button';
import { canSubmitOrder, EMPTY_ORDER_DRAFT } from './orderDraft';
import { RequestOrderForm } from './RequestOrderForm';
import { RequestOrderSuccess } from './RequestOrderSuccess';

const FOOTER_BUTTON = 'min-h-12! px-5! py-2! font-bold';

interface RequestOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RequestOrderModal({ isOpen, onClose }: RequestOrderModalProps) {
  const formId = useId();
  const [draft, setDraft] = useState(EMPTY_ORDER_DRAFT);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const canSubmit = canSubmitOrder(draft);

  if (submittedName) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        showCloseButton={false}
        classNames="max-w-160!"
        footer={
          <div className="flex justify-end">
            <Button
              variant="secondary_simple"
              width="narrow"
              className={FOOTER_BUTTON}
              onClick={onClose}
              data-gamepad-cancel
              data-gamepad-modal-item
            >
              {t('translationRequests.orderModal.close')}
            </Button>
          </div>
        }
      >
        <RequestOrderSuccess gameName={submittedName} />
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('translationRequests.orderModal.title')}
      description={t('translationRequests.orderModal.text')}
      classNames="max-w-160!"
      footer={
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="secondary_simple"
            width="narrow"
            className={FOOTER_BUTTON}
            onClick={onClose}
            data-gamepad-cancel
            data-gamepad-modal-item
          >
            {t('translationRequests.orderModal.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="gradient"
            width="narrow"
            className={`${FOOTER_BUTTON} from-color-main! to-color-mixed!`}
            disabled={!canSubmit}
            data-gamepad-confirm
            data-gamepad-modal-item
          >
            {t('translationRequests.orderModal.submit')}
          </Button>
        </div>
      }
    >
      <RequestOrderForm
        id={formId}
        draft={draft}
        onChange={setDraft}
        onSubmit={() => {
          if (canSubmit) {
            setSubmittedName(draft.gameName.trim());
          }
        }}
      />
    </Modal>
  );
}
