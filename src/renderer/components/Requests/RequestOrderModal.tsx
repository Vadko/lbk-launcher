import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import { submitRequestOptions } from '../../queries/translationRequests';
import { Modal } from '../Modal/Modal';
import { EMPTY_ORDER_DRAFT, trimmedDraft } from './orderDraft';
import { RequestOrderFooter } from './RequestOrderFooter';
import { RequestOrderForm } from './RequestOrderForm';
import { RequestOrderSuccess } from './RequestOrderSuccess';
import { requestOrderError } from './requestOrderError';

interface RequestOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RequestOrderModal({ isOpen, onClose }: RequestOrderModalProps) {
  const formId = useId();
  const [draft, setDraft] = useState(EMPTY_ORDER_DRAFT);
  const { mutate, data, variables, error, isPending } = useMutation(submitRequestOptions);
  const sent = data && variables ? { request: data, name: variables.name } : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      // The answer names itself in its own heading, so the dialog only needs a label
      title={sent ? undefined : t('translationRequests.orderModal.title')}
      label={sent ? t('translationRequests.orderModal.successTitle') : undefined}
      description={sent ? undefined : t('translationRequests.orderModal.text')}
      showCloseButton={!sent}
      classNames="max-w-160!"
      footer={
        <RequestOrderFooter
          isSent={sent !== null}
          formId={formId}
          isPending={isPending}
          onClose={onClose}
        />
      }
    >
      {sent ? (
        <RequestOrderSuccess gameName={sent.name} request={sent.request} />
      ) : (
        <RequestOrderForm
          id={formId}
          draft={draft}
          error={error && requestOrderError(error.failure.code)}
          onChange={setDraft}
          onSubmit={() => {
            if (!isPending) {
              mutate(trimmedDraft(draft));
            }
          }}
        />
      )}
    </Modal>
  );
}
