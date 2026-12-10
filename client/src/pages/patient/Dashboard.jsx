import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Activity, ArrowRight, FileText, Search, Upload } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { patientApi } from '@/api/patient.api';
import { Card, Skeleton, EmptyState } from '@/components/ui/Card';
import { buttonVariants } from '@/components/ui/Button';
import { RecordCard } from '@/components/shared/RecordCard';

export default function PatientDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['patient-dashboard'],
    queryFn: patientApi.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-700 dark:text-rose-400">Failed to load your dashboard.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className={buttonVariants({
            variant: 'outline',
            size: 'sm',
            shape: 'pill',
            className: 'mt-3',
          })}
        >
          Retry
        </button>
      </Card>
    );
  }

  const counts = data?.counts || { records: 0, activeConsents: 0, upcomingAppointments: 0 };

  return (
    <div className="space-y-8">
      <Helmet>
        <title>Patient Dashboard | {APP_NAME}</title>
      </Helmet>

      {/* Clean Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {t('patient.hello')}, {user?.name}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">{t('patient.dashboardSubtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/patient/records" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t('patient.uploadRecords')}</span>
          </Link>
          <Link
            to="/patient/doctors"
            className={buttonVariants({ variant: 'outline', size: 'sm', shape: 'pill' })}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t('patient.findSpecialist')}</span>
          </Link>
        </div>
      </section>

      {/* Real Database Counts */}
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">{t('patient.medicalRecords')}</dt>
          <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-ink">
            {counts.records}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">
            {t('patient.upcomingAppointments')}
          </dt>
          <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-primary-700 dark:text-primary-400">
            {counts.upcomingAppointments}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-muted px-6 py-5">
          <dt className="text-xs font-medium text-ink-muted">{t('patient.activeConsents')}</dt>
          <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-ink">
            {counts.activeConsents}
          </dd>
        </div>
      </dl>

      {/* Two-Column Overview */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-ink">Recent Medical Records</h2>
            <Link
              to="/patient/records"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {data?.recentRecords?.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.recentRecords.map((rec) => (
                <RecordCard key={rec._id} record={rec} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No medical records yet"
              description="Upload prescriptions, lab reports, or discharge summaries to organize your health history."
              action={
                <Link
                  to="/patient/records"
                  className={buttonVariants({ size: 'sm', shape: 'pill' })}
                >
                  Upload first record
                </Link>
              }
            />
          )}
        </section>

        <aside className="space-y-6 lg:col-span-4">
          {data?.nextAppointment ? (
            <div className="rounded-2xl bg-[#161618] p-6 text-[#F5F5F7]">
              <p className="text-xs font-medium text-primary-300">Next Appointment</p>
              <h2 className="mt-2 font-display text-xl font-bold text-white">
                Dr. {data.nextAppointment.doctor?.name}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#B5B5BC]">
                {formatDate(data.nextAppointment.slotStart, 'en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
              <div className="mt-5">
                <Link
                  to="/patient/appointments"
                  className={buttonVariants({
                    variant: 'outline',
                    size: 'sm',
                    shape: 'pill',
                    className: 'w-full border-white/30 bg-white/10 text-white hover:bg-white/20',
                  })}
                >
                  View Appointment
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-surface-muted p-6">
              <h2 className="font-display text-base font-semibold text-ink">Next Appointment</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                No upcoming appointments scheduled.
              </p>
              <Link
                to="/patient/doctors"
                className={buttonVariants({
                  variant: 'outline',
                  size: 'sm',
                  shape: 'pill',
                  className: 'mt-4 w-full bg-surface-elevated',
                })}
              >
                Book a Consultation
              </Link>
            </div>
          )}

          <section className="rounded-2xl bg-surface-muted p-6">
            <div className="flex items-center justify-between pb-3">
              <h2 className="font-display text-base font-semibold text-ink">Vitals Snapshot</h2>
              <Link
                to="/patient/profile"
                className="text-xs font-medium text-primary-700 hover:underline dark:text-primary-400"
              >
                Log vitals
              </Link>
            </div>
            {data?.latestVitals?.length ? (
              <dl className="divide-y divide-line border-t border-line text-sm">
                {data.latestVitals.map((v) => {
                  const displayVal =
                    typeof v.value === 'object' && v.value !== null
                      ? `${v.value.systolic}/${v.value.diastolic}`
                      : v.value;
                  return (
                    <div key={v._id} className="flex items-center justify-between py-2.5">
                      <dt className="text-xs font-medium capitalize text-ink-muted">
                        {v.type.replace('_', ' ')}
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-ink">
                        {displayVal} {v.unit}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <div className="flex items-center gap-2 border-t border-line pt-3 text-sm text-ink-muted">
                <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>No vitals logged yet.</span>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
