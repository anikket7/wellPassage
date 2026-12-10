import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { Label } from './Input';

export const Select = forwardRef(
  ({ className, label, error, hint, id, required, options = [], children, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const hintId = `${selectId}-hint`;
    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <Label htmlFor={selectId} required={required}>
            {label}
          </Label>
        ) : null}
        {hint ? (
          <p id={hintId} className="text-xs text-ink-muted">
            {hint}
          </p>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy || undefined}
          className={cn(
            'block w-full min-h-[42px] rounded-md border px-3 py-2 text-base sm:text-sm transition-colors',
            'bg-surface-elevated text-ink',
            error
              ? 'border-rose-600'
              : 'border-line-strong focus:border-primary-700 dark:focus:border-primary-400',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        {error ? (
          <p
            id={errorId}
            role="alert"
            className="text-xs font-medium text-rose-700 dark:text-rose-400"
          >
            {error}
          </p>
        ) : null}
      </div>
    );
  }
);
Select.displayName = 'Select';
export default Select;
