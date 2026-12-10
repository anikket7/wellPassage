import { ShieldAlert, FileText } from 'lucide-react';
import { AI_DISCLAIMER } from '@/lib/constants';
import { cn } from '@/lib/utils';

export function DisclaimerBanner({ className }) {
  return (
    <div
      role="note"
      className={cn(
        'flex items-start gap-3 rounded-md border border-signal-100 bg-signal-50 px-4 py-3 text-sm text-signal-800 dark:border-signal-700 dark:bg-signal-800/30 dark:text-amber-200',
        className
      )}
    >
      <ShieldAlert
        className="mt-0.5 h-5 w-5 shrink-0 text-signal-700 dark:text-amber-300"
        aria-hidden="true"
      />
      <p className="font-medium">{AI_DISCLAIMER}</p>
    </div>
  );
}

export function SourceLink({ label = 'View source', onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md border border-primary-200 bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-800 hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-900/40 dark:text-primary-200 dark:hover:bg-primary-900/60"
    >
      <FileText className="h-3 w-3" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function StatCard({ title, value, subtitle }) {
  return (
    <div className="rounded-2xl bg-surface-muted px-6 py-5">
      <p className="text-xs font-medium text-ink-muted">{title}</p>
      <p className="mt-1.5 font-display text-3xl font-semibold tabular-nums tracking-tight text-ink">
        {value}
      </p>
      {subtitle ? <p className="mt-1 text-xs text-ink-muted">{subtitle}</p> : null}
    </div>
  );
}
