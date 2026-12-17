import { InfoIcon, LinkIcon, SearchIcon } from 'lucide-react';
import { t } from '@/shared/i18n/i18n';
import { Input } from '../ui/Input';
import type { OrderDraft } from './orderDraft';
import { RequestOrderField } from './RequestOrderField';

const HOW_IT_WORKS = ['funding', 'free', 'exists'] as const;

interface RequestOrderFormProps {
  id: string;
  draft: OrderDraft;
  error: string | null;
  onChange: (draft: OrderDraft) => void;
  onSubmit: () => void;
}

export function RequestOrderForm({
  id,
  draft,
  error,
  onChange,
  onSubmit,
}: RequestOrderFormProps) {
  return (
    <form
      id={id}
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <RequestOrderField label={t('translationRequests.orderModal.gameName')} required>
        <Input
          value={draft.gameName}
          onChange={(gameName) => onChange({ ...draft, gameName })}
          placeholder={t('translationRequests.orderModal.gameNamePlaceholder')}
          icon={<SearchIcon size={20} className="text-text-muted" />}
          maxLength={200}
          required
          autoFocus
          data-gamepad-modal-item
        />
      </RequestOrderField>

      <RequestOrderField label={t('translationRequests.orderModal.storeUrl')}>
        <Input
          type="url"
          value={draft.storeUrl}
          onChange={(storeUrl) => onChange({ ...draft, storeUrl })}
          placeholder="https://store.steampowered.com/app/…"
          maxLength={500}
          icon={<LinkIcon size={20} className="text-text-muted" />}
          data-gamepad-modal-item
        />
      </RequestOrderField>

      <RequestOrderField
        label={t('translationRequests.orderModal.email')}
        hint={t('translationRequests.orderModal.emailHint')}
      >
        <Input
          type="email"
          value={draft.email}
          onChange={(email) => onChange({ ...draft, email })}
          placeholder="you@example.com"
          maxLength={254}
          data-gamepad-modal-item
        />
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
