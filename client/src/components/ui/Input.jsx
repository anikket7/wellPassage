import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

export const Label = forwardRef(({ className, children, required, ...props }, ref) => (
  <label ref={ref} className={cn('block text-sm font-medium text-ink', className)} {...props}>
    {children}
    {required ? (
      <span className="ml-1 text-rose-700 dark:text-rose-400" aria-hidden="true">
        *
      </span>
    ) : null}
  </label>
));
Label.displayName = 'Label';

export const Input = forwardRef(
  ({ className, label, error, hint, id, required, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;

    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <Label htmlFor={inputId} required={required}>
            {label}
          </Label>
        ) : null}
        {hint ? (
          <p id={hintId} className="text-xs text-ink-muted">
            {hint}
          </p>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy || undefined}
          className={cn(
            'block w-full min-h-[42px] rounded-md border px-3 py-2 text-base sm:text-sm transition-colors',
            'bg-surface-elevated text-ink placeholder:text-[color:var(--color-placeholder)]',
            error
              ? 'border-rose-600 focus:border-rose-700'
              : 'border-line-strong focus:border-primary-700 dark:focus:border-primary-400',
            className
          )}
          {...props}
        />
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
Input.displayName = 'Input';

export const Textarea = forwardRef(
  ({ className, label, error, hint, id, required, rows = 4, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;
    const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <Label htmlFor={inputId} required={required}>
            {label}
          </Label>
        ) : null}
        {hint ? (
          <p id={hintId} className="text-xs text-ink-muted">
            {hint}
          </p>
        ) : null}
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy || undefined}
          className={cn(
            'block w-full rounded-md border px-3 py-2 text-base sm:text-sm transition-colors',
            'bg-surface-elevated text-ink placeholder:text-[color:var(--color-placeholder)]',
            error
              ? 'border-rose-600 focus:border-rose-700'
              : 'border-line-strong focus:border-primary-700 dark:focus:border-primary-400',
            className
          )}
          {...props}
        />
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
Textarea.displayName = 'Textarea';
