import { cn } from '@/lib/utils';

export function Stepper({ steps = [], currentStep = 0 }) {
  return (
    <nav aria-label="Progress steps" className="w-full">
      <ol className="flex flex-wrap items-center justify-between gap-2">
        {steps.map((label, idx) => {
          const isCompleted = idx < currentStep;
          const isCurrent = idx === currentStep;
          return (
            <li key={label} className="flex flex-1 items-center gap-2 min-w-[110px]">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold',
                  isCompleted &&
                    'bg-primary-700 text-white dark:bg-primary-500 dark:text-[#111313]',
                  isCurrent &&
                    'border-2 border-primary-700 bg-primary-50 text-primary-800 dark:border-primary-400 dark:bg-primary-900/40 dark:text-primary-200',
                  !isCompleted &&
                    !isCurrent &&
                    'border border-line-strong bg-surface-elevated text-ink-muted'
                )}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {isCompleted ? (
                  <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4" aria-hidden="true">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 4.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  idx + 1
                )}
              </span>
              <span
                className={cn(
                  'text-xs sm:text-sm font-medium',
                  isCurrent ? 'text-ink' : 'text-ink-muted'
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function DataTable({
  caption,
  columns = [],
  data = [],
  keyField = '_id',
  emptyState = null,
}) {
  if (!data.length && emptyState) {
    return emptyState;
  }

  return (
    <div>
      {/* Desktop table */}
      <div
        role="region"
        aria-label={caption || 'Data table'}
        tabIndex={0}
        className="hidden overflow-x-auto rounded-lg border border-line md:block"
      >
        <table className="w-full border-collapse text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-surface-muted text-xs font-semibold text-ink-muted">
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col" className="px-4 py-3 font-semibold">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface-elevated">
            {data.map((row, rIdx) => (
              <tr key={row[keyField] || rIdx} className="hover:bg-surface-muted/60">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-ink">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card view */}
      <div className="space-y-3 md:hidden">
        {data.map((row, rIdx) => (
          <div
            key={row[keyField] || rIdx}
            className="space-y-2 rounded-lg border border-line bg-surface-elevated p-4 shadow-card"
          >
            {columns.map((col) => (
              <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                <span className="font-medium text-ink-muted">{col.header}</span>
                <span className="text-right text-ink">
                  {col.render ? col.render(row) : row[col.key]}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
