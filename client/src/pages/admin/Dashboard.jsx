import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { APP_NAME } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { adminApi } from '@/api/admin.api';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Card';

export default function AdminDashboard() {
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminApi.getStats,
  });

  const { data: aiMetrics, isLoading: loadingAi } = useQuery({
    queryKey: ['admin-ai-metrics'],
    queryFn: adminApi.getAiMetrics,
  });

  if (loadingStats || loadingAi) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const kpis = stats?.kpis || {};
  const totalRecords = aiMetrics?.totalRecords || 0;
  const successRate =
    totalRecords > 0 ? `${(((aiMetrics.processed || 0) / totalRecords) * 100).toFixed(1)}%` : '—';
  const signupsSeries = stats?.signupsSeries || [];
  const appointmentsByStatus = stats?.appointmentsByStatus || [];
  const specializationDistribution = stats?.specializationDistribution || [];

  return (
    <div className="space-y-8">
      <Helmet>
        <title>Admin Overview | {APP_NAME}</title>
      </Helmet>

      {/* Operational KPI Header */}
      <section className="overflow-hidden rounded-2xl bg-[#161618] text-[#F5F5F7]">
        <div className="border-b border-white/10 px-6 py-6">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Platform Analytics &amp; Operations
          </h1>
          <p className="mt-1 text-sm text-[#A1A1A6]">
            Live overview of verified doctors, registered users, consultations, and AI document
            processing.
          </p>
        </div>

        <dl className="grid sm:grid-cols-2 lg:grid-cols-4 sm:divide-x divide-white/10">
          <div className="px-6 py-5">
            <dt className="text-xs font-medium text-[#A1A1A6]">Registered Users</dt>
            <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-white">
              {kpis.totalUsers ?? 0}
            </dd>
          </div>
          <div className="border-t border-white/10 px-6 py-5 sm:border-t-0">
            <dt className="text-xs font-medium text-[#A1A1A6]">Verified Doctors</dt>
            <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-primary-300">
              {kpis.approvedDoctors ?? 0}
            </dd>
            <dd className="mt-0.5 text-xs text-amber-300">
              {kpis.pendingDoctors ?? 0} awaiting review
            </dd>
          </div>
          <div className="border-t border-white/10 px-6 py-5 lg:border-t-0">
            <dt className="text-xs font-medium text-[#A1A1A6]">Consultations</dt>
            <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-white">
              {kpis.totalAppointments ?? 0}
            </dd>
          </div>
          <div className="border-t border-white/10 px-6 py-5 lg:border-t-0">
            <dt className="text-xs font-medium text-[#A1A1A6]">Recorded Payments</dt>
            <dd className="mt-1.5 font-display text-3xl font-semibold tabular-nums text-white">
              {formatCurrency(kpis.totalRevenue || 0)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Signups & AI Processing */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader title="User Signups Trend" />
          {signupsSeries.length === 0 ? (
            <EmptyState
              title="No signup series data yet"
              description="Daily signup trends will appear as accounts are registered."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={signupsSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d2d2d7" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="signups" stroke="#0f6a62" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader title="AI Pipeline Metrics" />
          <div className="divide-y divide-line text-sm">
            <div className="flex items-center justify-between py-3 first:pt-0">
              <span className="text-ink-muted">Records Processed</span>
              <strong className="font-mono tabular-nums text-ink">
                {aiMetrics?.processed || 0} / {totalRecords}
              </strong>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-ink-muted">Success Rate</span>
              <strong className="font-mono tabular-nums text-ink">{successRate}</strong>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-ink-muted">Avg Processing Time</span>
              <strong className="font-mono tabular-nums text-ink">
                {totalRecords > 0 ? `${aiMetrics?.avgProcessingTimeMs || 0} ms` : '—'}
              </strong>
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="text-ink-muted">Briefs Generated</span>
              <strong className="font-mono tabular-nums text-ink">
                {aiMetrics?.totalSummaries || 0}
              </strong>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Appointments by Status" />
          {appointmentsByStatus.length === 0 ? (
            <EmptyState
              title="No appointments recorded yet"
              description="Consultation status counts will appear after bookings are created."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={appointmentsByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d2d2d7" />
                  <XAxis dataKey="status" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0f6a62" maxBarSize={48} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Verified Specialists by Department" />
          {specializationDistribution.length === 0 ? (
            <EmptyState
              title="No verified specialists yet"
              description="Department breakdown appears once practitioner accounts are approved."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={specializationDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d2d2d7" />
                  <XAxis dataKey="specialization" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#9a4d12" maxBarSize={48} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
