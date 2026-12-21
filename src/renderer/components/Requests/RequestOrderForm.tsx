import { InfoIcon, LinkIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/shared/i18n/i18n';
import type { TranslationRequestInput } from '@/shared/translation-requests-types';
import { useGamepadModeStore } from '../../store/useGamepadModeStore';
import { selectGamepadTarget } from '../../utils/selectGamepadTarget';
import { Input } from '../ui/Input';
import { invalidOrderFields, MAX_LENGTH, type OrderField } from './orderDraft';
import { RequestOrderField } from './RequestOrderField';

const HOW_IT_WORKS = ['funding', 'free', 'exists'] as const;

interface RequestOrderFormProps {
  id: string;
  draft: TranslationRequestInput;
  error: string | null;
  onChange: (draft: TranslationRequestInput) => void;
  onSubmit: () => void;
}

export function RequestOrderForm({
  id,
  draft,
  error,
  onChange,
  onSubmit,
}: RequestOrderFormProps) {
  const isGamepadMode = useGamepadModeStore((state) => state.isGamepadMode);
  // Nothing is marked wrong until the first try to send
  const [isChecked, setIsChecked] = useState(false);
  const invalid = isChecked ? invalidOrderFields(draft) : [];
  const errorOf = (field: OrderField) =>
    invalid.includes(field)
      ? t(`translationRequests.orderModal.invalidField.${field}`)
      : undefined;

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const [firstInvalid] = invalidOrderFields(draft);
    if (!firstInvalid) {
      onSubmit();
      return;
    }
    setIsChecked(true);
    const field = event.currentTarget.elements.namedItem(firstInvalid);
    if (!(field instanceof HTMLElement)) {
      return;
    }
    if (isGamepadMode) {
      selectGamepadTarget(field);
      void field.scrollIntoView({ block: 'nearest' });
    } else {
      field.focus();
    }
  };

  return (
    // noValidate: the browser's own check refuses a link without https://, which the server takes
    <form id={id} noValidate className="flex flex-col gap-6" onSubmit={handleSubmit}>
      <RequestOrderField
        label={t('translationRequests.orderModal.gameName')}
        error={errorOf('name')}
        required
      >
        {(control) => (
          <Input
            {...control}
            name="name"
            value={draft.name}
            onChange={(name) => onChange({ ...draft, name })}
            placeholder={t('translationRequests.orderModal.gameNamePlaceholder')}
            icon={<SearchIcon size={20} className="text-text-muted" />}
            maxLength={MAX_LENGTH.name}
            required
            autoFocus
            data-gamepad-modal-item
          />
        )}
      </RequestOrderField>

      <RequestOrderField
        label={t('translationRequests.orderModal.storeUrl')}
        error={errorOf('storeUrl')}
      >
        {(control) => (
          <Input
            {...control}
            type="url"
            name="storeUrl"
            value={draft.storeUrl}
            onChange={(storeUrl) => onChange({ ...draft, storeUrl })}
            placeholder={t('translationRequests.orderModal.storeUrlPlaceholder')}
            maxLength={MAX_LENGTH.storeUrl}
            icon={<LinkIcon size={20} className="text-text-muted" />}
            data-gamepad-modal-item
          />
        )}
      </RequestOrderField>

      <RequestOrderField
        label={t('translationRequests.orderModal.email')}
        hint={t('translationRequests.orderModal.emailHint')}
        error={errorOf('email')}
      >
        {(control) => (
          <Input
            {...control}
            type="email"
            name="email"
            value={draft.email}
            onChange={(email) => onChange({ ...draft, email })}
            placeholder={t('translationRequests.orderModal.emailPlaceholder')}
            maxLength={MAX_LENGTH.email}
            data-gamepad-modal-item
          />
        )}
      </RequestOrderField>

      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-glass p-5">
        <p className="flex items-center gap-2 font-semibold text-text-main">
          <InfoIcon size={20} className="text-color-main" />
          {t('translationRequests.orderModal.howTitle')}
        </p>
        <ul className="flex flex-col gap-1.5 pl-7 text-xs text-text-muted">
          {HOW_IT_WORKS.map((item) => (
            <li key={item}>• {t(`translationRequests.orderModal.how.${item}`)}</li>
          ))}
        </ul>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
