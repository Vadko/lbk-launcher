import { useMutation } from '@tanstack/react-query';
import { Send } from 'lucide';
import { useId, useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { submitRequestOptions } from '../../queries/translationRequests';
import { Modal } from '../Modal/Modal';
import { AppActionIcon } from '../ui/AppActionIcon';
import { Button } from '../ui/Button';
import { canSubmitOrder, EMPTY_ORDER_DRAFT } from './orderDraft';
import { RequestOrderForm } from './RequestOrderForm';
import { RequestOrderSuccess } from './RequestOrderSuccess';
import { requestOrderError } from './requestOrderError';

const FOOTER_BUTTON = 'min-h-12! px-5! py-2! font-bold';

interface RequestOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RequestOrderModal({ isOpen, onClose }: RequestOrderModalProps) {
  const formId = useId();
  const [draft, setDraft] = useState(EMPTY_ORDER_DRAFT);
  const { mutate, data, variables, error, isPending } = useMutation(submitRequestOptions);
  const canSubmit = canSubmitOrder(draft);

  if (data && variables) {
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
        <RequestOrderSuccess gameName={variables.name} request={data} />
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
            aria-busy={isPending}
            data-gamepad-confirm
            data-gamepad-modal-item
          >
            <AppActionIcon
              phase={isPending ? 'pending' : 'idle'}
              icon={Send}
              size={18}
              inheritColor
            />
            {t('translationRequests.orderModal.submit')}
          </Button>
        </div>
      }
    >
      <RequestOrderForm
        id={formId}
        draft={draft}
        error={error && requestOrderError(error.failure.code)}
        onChange={setDraft}
        onSubmit={() => {
          if (canSubmit && !isPending) {
            mutate({
              name: draft.gameName.trim(),
              storeUrl: draft.storeUrl.trim(),
              email: draft.email.trim(),
            });
          }
        }}
      />
    </Modal>
  );
}
