import { A, G, pipe } from '@mobily/ts-belt';
import { useId } from 'react';
import { t } from '@/shared/i18n/i18n';

type ControlProps = Pick<
  React.ComponentProps<'input'>,
  'id' | 'aria-invalid' | 'aria-describedby'
>;

interface RequestOrderFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: (control: ControlProps) => React.ReactNode;
}

export function RequestOrderField({
  label,
  required = false,
  hint,
  error,
  children,
}: RequestOrderFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = pipe(
    [error ? errorId : null, hint ? hintId : null],
    A.filter(G.isNotNullable),
    A.join(' ')
  );

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-text-main">
        {label}{' '}
        {required ? (
          <span aria-hidden className="text-red-400">
            *
          </span>
        ) : (
          <span className="font-normal text-text-muted">
            {t('translationRequests.orderModal.optional')}
          </span>
        )}
      </label>
      {children({
        id,
        'aria-invalid': !!error,
        'aria-describedby': describedBy || undefined,
      })}
      {error && (
        <span id={errorId} className="text-xs text-red-400">
          {error}
        </span>
      )}
      {hint && (
        <span id={hintId} className="text-xs text-text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}
