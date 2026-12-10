import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/Button';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getNextSlotSummary(doctor) {
  if (doctor.nextAvailableSlot) {
    return new Date(doctor.nextAvailableSlot).toLocaleString('en-IN', {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  const availability = doctor.availability;
  if (!Array.isArray(availability) || availability.length === 0) {
    return 'Check schedule';
  }

  const today = new Date().getDay();
  let bestDiff = 8;
  let bestEntry = null;
  for (const block of availability) {
    const diff = (Number(block.dayOfWeek) - today + 7) % 7 || 7;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestEntry = block;
    }
  }
  if (!bestEntry) return 'Check schedule';
  const dayLabel = bestDiff === 1 ? 'Tomorrow' : DAY_NAMES[bestEntry.dayOfWeek] || 'Upcoming';
  return `${dayLabel}, ${bestEntry.startTime}`;
}

export function DoctorCard({ doctor }) {
  const userId = doctor.user?._id || doctor.user;
  const name = doctor.user?.name || 'Specialist';
  const languagesText = doctor.languages?.length ? doctor.languages.join(', ') : null;
  const nextSlot = getNextSlotSummary(doctor);
  const hasRealRating = Number(doctor.ratingCount) > 0 && Number(doctor.ratingAvg) > 0;

  return (
    <article className="flex flex-col justify-between rounded-2xl bg-surface-muted p-6 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">Dr. {name}</h3>
            <p className="text-xs font-semibold text-primary-700 dark:text-primary-400">
              {doctor.specialization}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {doctor.qualifications?.length ? `${doctor.qualifications.join(', ')} • ` : ''}
              {doctor.experienceYears || 0} yrs experience
            </p>
          </div>
          {hasRealRating ? (
            <span className="shrink-0 rounded-full bg-surface-elevated px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
              {doctor.ratingAvg.toFixed(1)}/5 ({doctor.ratingCount})
            </span>
          ) : null}
        </div>

        <dl className="grid grid-cols-1 gap-2 border-t border-line pt-3 text-xs">
          {languagesText ? (
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-ink-muted">Languages</dt>
              <dd className="font-medium text-ink text-right">{languagesText}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-ink-muted">Consultation fee</dt>
            <dd className="font-mono text-sm font-semibold tabular-nums text-ink">
              {formatCurrency(doctor.consultationFee)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-ink-muted">Next available</dt>
            <dd className="font-mono font-medium text-primary-700 dark:text-primary-400">
              {nextSlot}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex gap-2.5 pt-2">
        <Link
          to={`/patient/doctors/${userId}`}
          className={buttonVariants({
            variant: 'outline',
            size: 'sm',
            shape: 'pill',
            className: 'flex-1 bg-surface-elevated',
          })}
        >
          Profile
        </Link>
        <Link
          to={`/patient/book/${userId}`}
          className={buttonVariants({ size: 'sm', shape: 'pill', className: 'flex-1' })}
        >
          Book
        </Link>
      </div>
    </article>
  );
}

export default DoctorCard;
