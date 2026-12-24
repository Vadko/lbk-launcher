import { CheckIcon } from 'lucide-react';
import { forwardRef } from 'react';

interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
  id?: string;
}

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ checked, onCheckedChange, className, id }, ref) => {
    return (
      <button
        ref={ref}
        role="checkbox"
        aria-checked={checked}
        type="button"
        data-gamepad-action
        id={id}
        onClick={() => onCheckedChange(!checked)}
        className={`
          relative inline-flex h-5 w-5 items-center justify-center rounded-sm border-2 
          transition-colors duration-200 ease-in-out focus:outline-hidden 
          ${
            checked
              ? 'bg-color-accent border-color-accent text-text-dark'
              : 'bg-transparent border-border hover:border-border-hover'
          } 
          ${className || ''}
        `}
      >
        {checked && <CheckIcon size={14} className="text-current" />}
      </button>
    );
  }
);

Checkbox.displayName = 'Checkbox';
