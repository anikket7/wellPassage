import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { APP_NAME, APPOINTMENT_STATUS_BADGES } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { adminApi } from '@/api/admin.api';
import { Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { DataTable } from '@/components/ui/DataTable';

export default function AdminAppointments() {
  const [status, setStatus] = useState('');
  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['admin-appointments', status],
    queryFn: () => adminApi.getAppointments(status ? { status } : undefined),
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>All Appointments | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Platform Appointments</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Overview of booked consultations, scheduled slots, and payment states.
          </p>
        </div>
        <div className="w-48">
          <Select
            label="Filter status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'completed', label: 'Completed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <DataTable
          caption="All consultations"
          data={appointments}
          columns={[
            {
              key: 'patient',
              header: 'Patient',
              render: (a) => a.patient?.name || 'Patient',
            },
            {
              key: 'doctor',
              header: 'Doctor',
              render: (a) => `Dr. ${a.doctor?.name || ''}`,
            },
            {
              key: 'slotStart',
              header: 'Scheduled',
              render: (a) => (
                <span className="font-mono text-xs tabular-nums">
                  {new Date(a.slotStart).toLocaleString()}
                </span>
              ),
            },
            {
              key: 'fee',
              header: 'Fee',
              render: (a) => (
                <span className="tabular-nums">
                  {formatCurrency(a.fee)} ({a.paymentStatus})
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (a) => {
                const info =
                  APPOINTMENT_STATUS_BADGES[a.status] || APPOINTMENT_STATUS_BADGES.pending;
                return <Badge variant={info.variant}>{info.label}</Badge>;
              },
            },
          ]}
        />
      )}
    </div>
  );
}
