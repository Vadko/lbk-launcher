import { Send } from 'lucide';
import { t } from '@/shared/i18n/i18n';
import { AppActionIcon } from '../ui/AppActionIcon';
import { Button } from '../ui/Button';

const FOOTER_BUTTON = 'min-h-12! px-5! py-2! font-bold';

interface RequestOrderFooterProps {
  isSent: boolean;
  formId: string;
  isPending: boolean;
  onClose: () => void;
}

export function RequestOrderFooter({
  isSent,
  formId,
  isPending,
  onClose,
}: RequestOrderFooterProps) {
  return (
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
        {t(
          isSent
            ? 'translationRequests.orderModal.close'
            : 'translationRequests.orderModal.cancel'
        )}
      </Button>
      {!isSent && (
        <Button
          type="submit"
          form={formId}
          variant="gradient"
          width="narrow"
          className={`${FOOTER_BUTTON} from-color-main! to-color-mixed!`}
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
      )}
    </div>
  );
}
