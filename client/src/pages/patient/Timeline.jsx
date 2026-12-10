import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Activity, Calendar } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { recordsApi } from '@/api/records.api';
import { Card, Skeleton, EmptyState } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

const TYPE_OPTIONS = [
  { value: '', label: 'All document types' },
  { value: 'prescription', label: 'Prescriptions' },
  { value: 'lab_report', label: 'Lab Reports' },
  { value: 'imaging', label: 'Imaging' },
  { value: 'discharge_summary', label: 'Discharge Summaries' },
  { value: 'vaccination', label: 'Vaccinations' },
];

export default function Timeline() {
  const [type, setType] = useState('');
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['patient-timeline', type],
    queryFn: () => recordsApi.getTimeline(type ? { type } : undefined),
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Medical Timeline | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Medical Timeline</h1>
          <p className="text-sm text-ink-muted">
            Chronological view built from your uploaded and extracted health records.
          </p>
        </div>
        <div className="w-56">
          <Select
            label="Filter by type"
            options={TYPE_OPTIONS}
            value={type}
            onChange={(e) => setType(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No timeline events yet"
          description="Upload medical records to generate your chronological medical history."
        />
      ) : (
        <ol className="relative space-y-6 border-l-2 border-primary-200 pl-6 dark:border-primary-800">
          {events.map((ev) => (
            <li key={ev.recordId} className="relative">
              <span
                className="absolute -left-[31px] top-1 flex h-4 w-4 rounded-full border-2 border-surface bg-primary-700 dark:bg-primary-400"
                aria-hidden="true"
              />
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={`/patient/records/${ev.recordId}`}
                    className="font-display font-semibold text-ink hover:text-primary-700 dark:hover:text-primary-400"
                  >
                    {ev.title}
                  </Link>
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <Badge variant="neutral">{ev.type.replace('_', ' ')}</Badge>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(ev.date)}
                    </span>
                  </div>
                </div>
                {ev.providerName ? (
                  <p className="mt-1 text-xs text-ink-muted">Provider: {ev.providerName}</p>
                ) : null}
                {ev.highlights?.length ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
                    {ev.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-ink-muted">
                    Document recorded ({ev.processingStatus}).
                  </p>
                )}
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
