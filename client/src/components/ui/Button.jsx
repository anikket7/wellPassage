import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const variantStyles = {
  primary:
    'bg-primary-700 text-white hover:bg-primary-800 dark:bg-primary-500 dark:text-[#111313] dark:hover:bg-primary-400',
  secondary:
    'border border-line bg-surface-muted text-ink hover:border-line-strong hover:bg-surface-elevated',
  outline: 'border border-line-strong bg-transparent text-ink hover:bg-surface-muted',
  ghost: 'bg-transparent text-ink-muted hover:bg-surface-muted hover:text-ink',
  danger: 'bg-rose-700 text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500',
};

const sizeStyles = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-sm',
  md: 'min-h-[42px] px-5 py-2 text-sm',
  lg: 'min-h-[48px] px-7 py-3 text-base',
};

const shapeStyles = {
  default: 'rounded-lg',
  pill: 'rounded-full',
};

export function buttonVariants({
  variant = 'primary',
  size = 'md',
  shape = 'default',
  className = '',
} = {}) {
  return cn(
    'inline-flex select-none touch-manipulation items-center justify-center gap-2 font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out-expo active:scale-[0.985]',
    'disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100',
    shapeStyles[shape] || shapeStyles.default,
    variantStyles[variant] || variantStyles.primary,
    sizeStyles[size] || sizeStyles.md,
    className
  );
}

export const Button = forwardRef(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      shape = 'default',
      loading = false,
      disabled,
      type = 'button',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={buttonVariants({ variant, size, shape, className })}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
