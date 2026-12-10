import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { RECORD_STATUS_BADGES } from '@/lib/constants';
import { formatDate } from '@/lib/utils';

const TYPE_LABELS = {
  prescription: 'Prescription',
  lab_report: 'Lab Report',
  imaging: 'Imaging',
  discharge_summary: 'Discharge Summary',
  vaccination: 'Vaccination',
  other: 'Other',
};

export function RecordCard({ record, view = 'grid' }) {
  const statusInfo = RECORD_STATUS_BADGES[record.processingStatus] || RECORD_STATUS_BADGES.uploaded;

  if (view === 'list') {
    return (
      <Link
        to={`/patient/records/${record._id}`}
        className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-elevated px-5 py-4 transition-colors hover:bg-surface-muted/70"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-primary-700 dark:text-primary-400">
              {TYPE_LABELS[record.type] || record.type}
            </span>
            <span className="text-xs text-ink-muted">&bull; {formatDate(record.recordDate)}</span>
          </div>
          <h3 className="mt-0.5 font-display text-base font-semibold text-ink truncate">
            {record.title}
          </h3>
        </div>
        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
      </Link>
    );
  }

  return (
    <Link
      to={`/patient/records/${record._id}`}
      className="group flex flex-col justify-between rounded-2xl bg-surface-muted p-5 transition-colors hover:bg-surface-elevated hover:ring-1 hover:ring-line"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-medium text-primary-700 dark:text-primary-400">
            {TYPE_LABELS[record.type] || record.type}
          </span>
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
        </div>
        <h3 className="mt-2.5 font-display text-base font-semibold text-ink line-clamp-2">
          {record.title}
        </h3>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5 font-mono">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDate(record.recordDate)}
        </span>
        {record.tags?.length ? (
          <span className="truncate max-w-[140px]">{record.tags.slice(0, 2).join(', ')}</span>
        ) : null}
      </div>
    </Link>
  );
}

export default RecordCard;
