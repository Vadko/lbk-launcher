import { t } from '@/shared/i18n/i18n';

interface RequestOrderFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}

export function RequestOrderField({
  label,
  required = false,
  hint,
  children,
}: RequestOrderFieldProps) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-text-main">
        {label}{' '}
        {required ? (
          <span className="text-red-400">*</span>
        ) : (
          <span className="font-normal text-text-muted">
            {t('translationRequests.orderModal.optional')}
          </span>
        )}
      </span>
      {children}
      {hint && <span className="text-xs text-text-muted">{hint}</span>}
    </label>
  );
}
