import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Calendar, MessageSquarePlus, Video } from 'lucide-react';
import { APP_NAME, APPOINTMENT_STATUS_BADGES } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { appointmentsApi } from '@/api/appointments.api';
import { reviewsApi } from '@/api/consultations.api';
import { useToast } from '@/context/ToastContext';
import { Skeleton, EmptyState } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';

export default function PatientAppointments() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('upcoming');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['patient-appointments', tab],
    queryFn: () => appointmentsApi.list({ tab }),
  });

  const cancelMutation = useMutation({
    mutationFn: () => appointmentsApi.cancel(cancelTarget._id, cancelReason),
    onSuccess: (res) => {
      toast.success(
        'Appointment cancelled',
        res.refunded ? 'Full refund has been issued.' : 'Appointment marked cancelled.'
      );
      setCancelTarget(null);
      setCancelReason('');
      queryClient.invalidateQueries({ queryKey: ['patient-appointments'] });
    },
    onError: (err) => toast.error('Cancel failed', err.response?.data?.message || err.message),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      reviewsApi.create({
        appointmentId: reviewTarget._id,
        rating: Number(rating),
        comment: reviewComment,
      }),
    onSuccess: () => {
      toast.success('Review submitted', 'Thank you for sharing your feedback.');
      setReviewTarget(null);
      setReviewComment('');
    },
    onError: (err) => toast.error('Review failed', err.response?.data?.message || err.message),
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>My Appointments | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Appointments</h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Track upcoming consultations, join video rooms, or review past visits.
          </p>
        </div>
        <Link to="/patient/doctors" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
          Book New Consultation
        </Link>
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
        <EmptyState
          icon={Calendar}
          title={`No ${tab} appointments`}
          description="Book a consultation with a verified specialist anytime."
        />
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
                      Dr. {appt.doctor?.name}
                    </h2>
                    <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    <Badge variant="neutral">{appt.paymentStatus}</Badge>
                  </div>
                  <p className="font-mono text-xs text-ink-muted">
                    {new Date(appt.slotStart).toLocaleString()} &bull; {appt.mode.toUpperCase()}{' '}
                    &bull;{' '}
                    <span className="font-semibold text-ink">{formatCurrency(appt.fee)}</span>
                  </p>
                  <p className="text-xs text-ink-muted">{appt.reason}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {appt.status === 'confirmed' ? (
                    <Link
                      to={`/consult/${appt._id}/waiting`}
                      className={buttonVariants({ size: 'sm' })}
                    >
                      <Video className="h-4 w-4" aria-hidden="true" />
                      <span>Join Waiting Room</span>
                    </Link>
                  ) : null}
                  {appt.status === 'completed' ? (
                    <Button variant="outline" size="sm" onClick={() => setReviewTarget(appt)}>
                      <MessageSquarePlus
                        className="h-4 w-4 text-primary-700 dark:text-primary-400"
                        aria-hidden="true"
                      />
                      <span>Rate &amp; Review</span>
                    </Button>
                  ) : null}
                  {['pending', 'confirmed'].includes(appt.status) ? (
                    <Button variant="outline" size="sm" onClick={() => setCancelTarget(appt)}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title="Cancel Appointment?"
        description="Cancellations made 4+ hours before the start time receive an automatic full refund."
      >
        <div className="space-y-4">
          <Input
            label="Reason (optional)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Schedule change..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCancelTarget(null)}>
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              Confirm Cancel
            </Button>
          </div>
        </div>
      </Dialog>
      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(o) => !o && setReviewTarget(null)}
        title={`Rate Dr. ${reviewTarget?.doctor?.name || ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reviewMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <span className="block text-sm font-medium mb-1">Rating</span>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n} stars`}
                  className={`rounded-md border px-3 py-1.5 font-mono text-sm font-semibold transition-colors ${
                    rating >= n
                      ? 'border-primary-700 bg-primary-50 text-primary-900 dark:border-primary-400 dark:bg-primary-900/40 dark:text-primary-200'
                      : 'border-line text-ink-muted hover:bg-surface-muted'
                  }`}
                >
                  {n} ★
                </button>
              ))}
            </div>
          </div>
          <Input
            label="Comment (optional)"
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="How was your consultation experience?"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReviewTarget(null)}>
              Close
            </Button>
            <Button type="submit" loading={reviewMutation.isPending}>
              Submit Review
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
