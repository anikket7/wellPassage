import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Stethoscope } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { doctorsApi } from '@/api/doctors.api';
import { Card, CardHeader, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { buttonVariants } from '@/components/ui/Button';
import { SlotPicker } from '@/components/shared/SlotPicker';

export default function DoctorProfile() {
  const { id } = useParams();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedSlot, setSelectedSlot] = useState(null);

  const { data: doctor, isLoading } = useQuery({
    queryKey: ['doctor-public', id],
    queryFn: () => doctorsApi.getById(id),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['doctor-reviews', id],
    queryFn: () => doctorsApi.getReviews(id),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!doctor) return <p className="text-sm text-rose-700 dark:text-rose-400">Doctor not found.</p>;

  const doctorUserId = doctor.user?._id || doctor.user;

  return (
    <div className="space-y-6">
      <Helmet>
        <title>
          Dr. {doctor.user?.name} | {APP_NAME}
        </title>
      </Helmet>

      <Link
        to="/patient/doctors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Specialists</span>
      </Link>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">Dr. {doctor.user?.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 font-medium text-primary-700 dark:text-primary-400">
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <span>{doctor.specialization}</span>
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              {doctor.qualifications?.join(', ')} &bull; {doctor.experienceYears} years experience
            </p>
            {doctor.languages?.length ? (
              <p className="mt-1 text-xs text-ink-muted">
                Languages:{' '}
                <span className="font-medium text-ink">{doctor.languages.join(', ')}</span>
              </p>
            ) : null}
            {doctor.hospitalAffiliation ? (
              <p className="mt-0.5 text-sm text-ink-muted">{doctor.hospitalAffiliation}</p>
            ) : null}
          </div>

          <div className="text-right">
            {Number(doctor.ratingCount) > 0 && Number(doctor.ratingAvg) > 0 ? (
              <Badge variant="success">
                <span>
                  {doctor.ratingAvg.toFixed(1)} / 5 ({doctor.ratingCount} reviews)
                </span>
              </Badge>
            ) : (
              <Badge variant="neutral">No reviews yet</Badge>
            )}
            <p className="mt-2 font-mono text-2xl font-bold text-ink">
              {formatCurrency(doctor.consultationFee)}
            </p>
          </div>
        </div>

        {doctor.bio ? (
          <p className="mt-4 border-t border-line pt-4 text-sm text-ink-muted leading-relaxed">
            {doctor.bio}
          </p>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="Available Slots" description="Pick a date and time to start booking." />
        <SlotPicker
          doctorId={doctorUserId}
          date={date}
          onDateChange={(d) => {
            setDate(d);
            setSelectedSlot(null);
          }}
          selectedSlot={selectedSlot}
          onSelectSlot={setSelectedSlot}
        />
        <div className="mt-5">
          <Link
            to={`/patient/book/${doctorUserId}${selectedSlot ? `?slotStart=${encodeURIComponent(selectedSlot.slotStart)}&slotEnd=${encodeURIComponent(selectedSlot.slotEnd)}` : ''}`}
            className={buttonVariants({ size: 'lg' })}
          >
            Continue to Book Consultation
          </Link>
        </div>
      </Card>

      <Card>
        <CardHeader title="Patient Reviews" />
        {reviews.length === 0 ? (
          <p className="text-sm text-ink-muted">No reviews yet.</p>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li
                key={r._id}
                className="rounded-md border border-line bg-surface-muted/40 p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{r.patient?.name || 'Patient'}</span>
                  <span className="font-mono text-xs text-ink-muted">
                    {formatDate(r.createdAt)}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs font-semibold text-signal-700 dark:text-amber-300">
                  Rating: {r.rating} / 5
                </p>
                {r.comment ? <p className="mt-1.5 text-ink-muted">{r.comment}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
