import { useQuery } from '@tanstack/react-query';
import { Clock } from 'lucide-react';
import { doctorsApi } from '@/api/doctors.api';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Card';

export function SlotPicker({ doctorId, date, onDateChange, selectedSlot, onSelectSlot }) {
  const { data: slots = [], isLoading } = useQuery({
    queryKey: ['doctor-slots', doctorId, date],
    queryFn: () => doctorsApi.getSlots(doctorId, date),
    enabled: Boolean(doctorId && date),
  });

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Input
          label="Select consultation date"
          type="date"
          min={new Date().toISOString().slice(0, 10)}
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : slots.length === 0 ? (
        <p className="rounded-md border border-dashed border-line-strong bg-surface-muted/40 p-4 text-sm text-ink-muted">
          No open slots available on this date. Please pick another day.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {slots.map((slot) => {
            const active = selectedSlot?.slotStart === slot.slotStart;
            const timeLabel = new Date(slot.slotStart).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <button
                key={slot.slotStart}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSlot(slot)}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border px-3 py-2 font-mono text-sm font-medium transition-colors ${
                  active
                    ? 'border-primary-700 bg-primary-700 text-white dark:border-primary-500 dark:bg-primary-500 dark:text-[#111313]'
                    : 'border-line-strong bg-surface-elevated text-ink hover:border-primary-700 hover:bg-surface-muted'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{timeLabel}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SlotPicker;
