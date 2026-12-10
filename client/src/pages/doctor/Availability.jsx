import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Plus, Trash2 } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { doctorsApi } from '@/api/doctors.api';
import { useToast } from '@/context/ToastContext';
import { Card, CardHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

const DAYS = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export default function DoctorAvailability() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-my-profile'],
    queryFn: doctorsApi.getMyProfile,
  });

  const [slots, setSlots] = useState([]);
  const [newBlock, setNewBlock] = useState({
    dayOfWeek: 1,
    startTime: '09:00',
    endTime: '13:00',
    slotMinutes: 20,
  });
  const [timeOff, setTimeOff] = useState({ from: '', to: '', reason: '' });

  useEffect(() => {
    if (data?.profile?.availability) {
      setSlots(data.profile.availability);
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (nextSlots) => doctorsApi.updateAvailability(nextSlots),
    onSuccess: () => {
      toast.success('Weekly schedule saved');
      queryClient.invalidateQueries({ queryKey: ['doctor-my-profile'] });
    },
    onError: (err) => toast.error('Save failed', err.response?.data?.message || err.message),
  });

  const addTimeOffMutation = useMutation({
    mutationFn: () => doctorsApi.addTimeOff(timeOff),
    onSuccess: () => {
      toast.success('Time-off block added');
      setTimeOff({ from: '', to: '', reason: '' });
      queryClient.invalidateQueries({ queryKey: ['doctor-my-profile'] });
    },
  });

  const removeTimeOffMutation = useMutation({
    mutationFn: (id) => doctorsApi.removeTimeOff(id),
    onSuccess: () => {
      toast.info('Time-off removed');
      queryClient.invalidateQueries({ queryKey: ['doctor-my-profile'] });
    },
  });

  if (isLoading) return <Skeleton className="h-96" />;

  const addScheduleRow = () => {
    const updated = [
      ...slots,
      {
        ...newBlock,
        dayOfWeek: Number(newBlock.dayOfWeek),
        slotMinutes: Number(newBlock.slotMinutes),
      },
    ];
    setSlots(updated);
    saveMutation.mutate(updated);
  };

  const removeScheduleRow = (idx) => {
    const updated = slots.filter((_, i) => i !== idx);
    setSlots(updated);
    saveMutation.mutate(updated);
  };

  const timeOffList = data?.profile?.timeOff || [];

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Availability &amp; Time Off | {APP_NAME}</title>
      </Helmet>

      <h1 className="border-b border-line pb-5 font-display text-2xl font-bold text-ink">
        Availability &amp; Time Off
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Weekly Schedule" description="Add consultation hours for each day." />
          <div className="mb-5 space-y-2">
            {slots.length === 0 ? (
              <p className="text-sm text-ink-muted">No weekly availability configured yet.</p>
            ) : (
              slots.map((s, idx) => (
                <div
                  key={`${s.dayOfWeek}-${s.startTime}-${idx}`}
                  className="flex items-center justify-between rounded-md border border-line bg-surface-muted/40 px-3 py-2 text-sm"
                >
                  <span className="text-ink">
                    <strong>{DAYS.find((d) => d.value === s.dayOfWeek)?.label}</strong>:{' '}
                    <span className="font-mono">
                      {s.startTime} &ndash; {s.endTime} ({s.slotMinutes} min)
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeScheduleRow(idx)}
                    aria-label="Remove slot block"
                    className="rounded p-1 text-rose-700 hover:bg-surface-elevated dark:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-4 items-end">
            <Select
              label="Day"
              options={DAYS}
              value={newBlock.dayOfWeek}
              onChange={(e) => setNewBlock((b) => ({ ...b, dayOfWeek: Number(e.target.value) }))}
            />
            <Input
              label="Start"
              type="time"
              value={newBlock.startTime}
              onChange={(e) => setNewBlock((b) => ({ ...b, startTime: e.target.value }))}
            />
            <Input
              label="End"
              type="time"
              value={newBlock.endTime}
              onChange={(e) => setNewBlock((b) => ({ ...b, endTime: e.target.value }))}
            />
            <Button onClick={addScheduleRow} loading={saveMutation.isPending}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Time-Off Blocks" description="Block specific dates or leaves." />
          {timeOffList.length > 0 ? (
            <ul className="mb-4 space-y-2">
              {timeOffList.map((off) => (
                <li
                  key={off._id}
                  className="flex items-center justify-between rounded-md border border-line bg-surface-muted/40 px-3 py-2 text-sm text-ink"
                >
                  <span className="font-mono text-xs">
                    {new Date(off.from).toLocaleDateString()} &ndash;{' '}
                    {new Date(off.to).toLocaleDateString()}
                    {off.reason ? ` (${off.reason})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTimeOffMutation.mutate(off._id)}
                    aria-label="Remove time off"
                    className="rounded p-1 text-rose-700 hover:bg-surface-elevated dark:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!timeOff.from || !timeOff.to) return;
              addTimeOffMutation.mutate();
            }}
            className="space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="From"
                type="date"
                required
                value={timeOff.from}
                onChange={(e) => setTimeOff((t) => ({ ...t, from: e.target.value }))}
              />
              <Input
                label="To"
                type="date"
                required
                value={timeOff.to}
                onChange={(e) => setTimeOff((t) => ({ ...t, to: e.target.value }))}
              />
            </div>
            <Input
              label="Reason (optional)"
              value={timeOff.reason}
              onChange={(e) => setTimeOff((t) => ({ ...t, reason: e.target.value }))}
            />
            <Button type="submit" loading={addTimeOffMutation.isPending}>
              Block Time Off
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
