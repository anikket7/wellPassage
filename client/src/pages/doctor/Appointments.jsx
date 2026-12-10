import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Calendar, FileSearch, Video } from 'lucide-react';
import { APP_NAME, APPOINTMENT_STATUS_BADGES } from '@/lib/constants';
import { appointmentsApi } from '@/api/appointments.api';
import { useToast } from '@/context/ToastContext';
import { Skeleton, EmptyState } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';

export default function DoctorAppointments() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('upcoming');

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['doctor-appointments', tab],
    queryFn: () => appointmentsApi.list({ tab }),
  });

  const confirmMutation = useMutation({
    mutationFn: (id) => appointmentsApi.confirm(id),
    onSuccess: () => {
      toast.success('Confirmed');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
    onError: (err) => toast.error('Action failed', err.response?.data?.message || err.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => appointmentsApi.cancel(id, 'Doctor unavailable'),
    onSuccess: () => {
      toast.info('Appointment cancelled & refunded if paid');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id) => appointmentsApi.complete(id, ''),
    onSuccess: () => {
      toast.success('Consultation marked completed');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Doctor Appointments | {APP_NAME}</title>
      </Helmet>

      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Appointments</h1>
        <p className="mt-0.5 text-sm text-ink-muted">
          Confirm paid requests, review cited AI patient briefs, and join consultations.
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : appointments.length === 0 ? (
        <EmptyState icon={Calendar} title={`No ${tab} appointments`} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface-elevated divide-y divide-line shadow-card">
          {appointments.map((appt) => {
            const statusInfo =
              APPOINTMENT_STATUS_BADGES[appt.status] || APPOINTMENT_STATUS_BADGES.pending;
            return (
              <div
                key={appt._id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-surface-muted/35"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-ink">
                      {appt.patient?.name}
                    </h2>
                    <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    <Badge variant="neutral">{appt.paymentStatus}</Badge>
                  </div>
                  <p className="font-mono text-xs text-ink-muted">
                    {new Date(appt.slotStart).toLocaleString()} &bull; {appt.mode.toUpperCase()}
                  </p>
                  <p className="text-xs text-ink-muted">{appt.reason}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/doctor/appointments/${appt._id}/brief`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    <FileSearch className="h-4 w-4" aria-hidden="true" />
                    <span>Patient Brief</span>
                  </Link>

                  {appt.status === 'pending' ? (
                    <Button
                      size="sm"
                      disabled={appt.fee > 0 && appt.paymentStatus !== 'paid'}
                      onClick={() => confirmMutation.mutate(appt._id)}
                    >
                      Confirm
                    </Button>
                  ) : null}

                  {appt.status === 'confirmed' ? (
                    <>
                      <Link
                        to={`/consult/${appt._id}/waiting`}
                        className={buttonVariants({ size: 'sm' })}
                      >
                        <Video className="h-4 w-4" aria-hidden="true" />
                        <span>Start Call</span>
                      </Link>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => completeMutation.mutate(appt._id)}
                      >
                        Complete
                      </Button>
                    </>
                  ) : null}

                  {['pending', 'confirmed'].includes(appt.status) ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => cancelMutation.mutate(appt._id)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
