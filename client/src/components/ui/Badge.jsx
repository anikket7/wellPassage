import { cn } from '@/lib/utils';

const variants = {
  neutral: 'bg-surface-muted text-ink-muted border border-line',
  info: 'bg-sky-50 text-sky-900 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800',
  success:
    'bg-pine-50 text-pine-700 border border-pine-100 dark:bg-pine-700/20 dark:text-primary-300 dark:border-primary-800',
  warning:
    'bg-signal-50 text-signal-700 border border-signal-100 dark:bg-signal-800/30 dark:text-amber-300 dark:border-signal-700',
  danger:
    'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  primary:
    'bg-primary-50 text-primary-800 border border-primary-200 dark:bg-primary-900/50 dark:text-primary-200 dark:border-primary-800',
};

export function Badge({ className, variant = 'neutral', children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        variants[variant] || variants.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
