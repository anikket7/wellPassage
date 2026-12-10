import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { AlertTriangle, ArrowRight, Calendar, Clock } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { doctorsApi } from '@/api/doctors.api';
import { appointmentsApi } from '@/api/appointments.api';
import { useToast } from '@/context/ToastContext';
import { EmptyState, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';

export default function DoctorDashboard() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-dashboard'],
    queryFn: doctorsApi.getDashboard,
  });

  const confirmMutation = useMutation({
    mutationFn: (id) => appointmentsApi.confirm(id),
    onSuccess: () => {
      toast.success('Appointment confirmed');
      queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
    onError: (err) => toast.error('Confirm failed', err.response?.data?.message || err.message),
  });

  if (isLoading) return <Skeleton className="h-96" />;

  const status = data?.verificationStatus || 'pending';
  const stats = data?.stats || {};
  const hasReviews = Number(stats.ratingCount) > 0 && Number(stats.ratingAvg) > 0;

  return (
    <div className="space-y-8">
      <Helmet>
        <title>Doctor Dashboard | {APP_NAME}</title>
      </Helmet>

      {/* Clean Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Doctor Workspace
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Review consultation requests, consented pre-consultation briefs, and your schedule.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/doctor/availability"
            className={buttonVariants({ variant: 'outline', size: 'sm', shape: 'pill' })}
          >
            Edit Availability
          </Link>
          <Link to="/doctor/profile" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
            Profile &amp; KYC
          </Link>
        </div>
      </section>

      {status !== 'approved' ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-signal-100 bg-signal-50 p-5 text-sm text-signal-800 dark:border-signal-700 dark:bg-signal-800/30 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Verification Status: <span className="font-mono uppercase">{status}</span>
              </p>
              <p className="mt-0.5">
                {status === 'rejected'
                  ? `Reason: ${data?.rejectionReason || 'Please update your documents and resubmit.'}`
                  : 'Complete your profile and upload your medical registration proof for admin approval.'}
              </p>
            </div>
          </div>
          <Link to="/doctor/profile" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
            Complete KYC
          </Link>
        </div>
      ) : null}

      {/* Real Shift Metrics */}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">Today&apos;s Consults</dt>
          <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-ink">
            {stats.todayCount || 0}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">Pending Requests</dt>
          <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-signal-700 dark:text-amber-300">
            {stats.pendingCount || 0}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">Completed Earnings</dt>
          <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-primary-700 dark:text-primary-400">
            {formatCurrency(stats.totalEarnings || 0)}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">Patient Reviews</dt>
          <dd className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-ink">
            {hasReviews
              ? `${stats.ratingAvg.toFixed(1)} / 5 (${stats.ratingCount})`
              : 'No reviews yet'}
          </dd>
        </div>
      </dl>

      {/* Schedule & Pending Requests */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-ink">Today&apos;s Schedule</h2>
            <Link
              to="/doctor/appointments"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
            >
              <span>All appointments</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {!data?.todayAppointments?.length ? (
            <EmptyState
              icon={Calendar}
              title="No appointments scheduled for today"
              description="Confirmed consultations for today will appear here with quick access to their briefs."
            />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-elevated">
              {data.todayAppointments.map((appt) => (
                <li
                  key={appt._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-primary-700 dark:text-primary-400">
                        {new Date(appt.slotStart).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="font-display text-base font-bold text-ink">
                        {appt.patient?.name}
                      </span>
                      <Badge variant="info">{appt.status}</Badge>
                    </div>
                    {appt.reason ? (
                      <p className="mt-1 text-xs text-ink-muted line-clamp-1">{appt.reason}</p>
                    ) : null}
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/doctor/appointments/${appt._id}/brief`}
                      className={buttonVariants({ variant: 'outline', size: 'sm', shape: 'pill' })}
                    >
                      AI Brief
                    </Link>
                    {appt.status === 'confirmed' ? (
                      <Link
                        to={`/consult/${appt._id}/waiting`}
                        className={buttonVariants({ size: 'sm', shape: 'pill' })}
                      >
                        Join Call
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-ink">Pending Requests</h2>

          {!data?.pendingRequests?.length ? (
            <EmptyState
              icon={Clock}
              title="No pending requests"
              description="New patient consultation bookings awaiting confirmation will appear here."
            />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-elevated">
              {data.pendingRequests.map((appt) => (
                <li
                  key={appt._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-ink truncate">
                      {appt.patient?.name}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-ink-muted">
                      {new Date(appt.slotStart).toLocaleString()} &bull; {appt.paymentStatus}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted line-clamp-2">{appt.reason}</p>
                  </div>
                  <Button
                    size="sm"
                    shape="pill"
                    disabled={appt.fee > 0 && appt.paymentStatus !== 'paid'}
                    loading={confirmMutation.isPending}
                    onClick={() => confirmMutation.mutate(appt._id)}
                  >
                    Confirm
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
