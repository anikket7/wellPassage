import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { CreditCard, ShieldCheck } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { doctorsApi } from '@/api/doctors.api';
import { patientApi } from '@/api/patient.api';
import { recordsApi } from '@/api/records.api';
import { appointmentsApi } from '@/api/appointments.api';
import { paymentsApi } from '@/api/payments.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SlotPicker } from '@/components/shared/SlotPicker';
import { VoiceInputButton } from '@/components/shared/VoiceInputButton';

const STEPS = ['Slot', 'Details', 'Consent', 'Review & Pay', 'Confirmed'];

export default function BookConsultation() {
  const { doctorId } = useParams();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const queryClient = useQueryClient();

  const initialSlotStart = searchParams.get('slotStart');
  const initialSlotEnd = searchParams.get('slotEnd');

  const [step, setStep] = useState(initialSlotStart ? 1 : 0);
  const [date, setDate] = useState(() =>
    initialSlotStart ? initialSlotStart.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [selectedSlot, setSelectedSlot] = useState(
    initialSlotStart ? { slotStart: initialSlotStart, slotEnd: initialSlotEnd } : null
  );
  const [mode, setMode] = useState('video');
  const [forMember, setForMember] = useState('');
  const [reason, setReason] = useState('');
  const [symptomsText, setSymptomsText] = useState('');
  const [shareScope, setShareScope] = useState('all');
  const [selectedRecordIds, setSelectedRecordIds] = useState([]);
  const [bookedAppointment, setBookedAppointment] = useState(null);

  const { data: doctor, isLoading: loadingDoc } = useQuery({
    queryKey: ['doctor-public', doctorId],
    queryFn: () => doctorsApi.getById(doctorId),
  });

  const { data: profileData } = useQuery({
    queryKey: ['patient-profile'],
    queryFn: patientApi.getProfile,
  });

  const { data: recordsData } = useQuery({
    queryKey: ['patient-records', 'for-booking'],
    queryFn: () => recordsApi.list({ limit: 50 }),
  });

  const bookAndPayMutation = useMutation({
    mutationFn: async () => {
      const appt = await appointmentsApi.book({
        doctorId,
        forMember: forMember || null,
        slotStart: selectedSlot.slotStart,
        slotEnd: selectedSlot.slotEnd,
        mode,
        reason,
        symptoms: symptomsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        shareScope,
        sharedRecordIds: shareScope === 'records' ? selectedRecordIds : [],
      });

      if (appt.fee > 0) {
        const order = await paymentsApi.createOrder(appt._id);
        await paymentsApi.verify({
          appointmentId: appt._id,
          orderId: order.orderId,
          paymentId: `demo_pay_${Date.now()}`,
        });
      }
      return appt;
    },
    onSuccess: (appt) => {
      setBookedAppointment(appt);
      setStep(4);
      toast.success('Booking confirmed & paid');
      queryClient.invalidateQueries({ queryKey: ['patient-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
    },
    onError: (err) => {
      toast.error('Booking failed', err.response?.data?.message || err.message);
    },
  });

  if (loadingDoc) return <Skeleton className="h-96" />;
  if (!doctor) return <p className="text-sm text-rose-700 dark:text-rose-400">Doctor not found.</p>;

  const familyMembers = profileData?.profile?.familyMembers || [];
  const records = recordsData?.data?.records || [];

  const toggleRecord = (id) => {
    setSelectedRecordIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Helmet>
        <title>Book Consultation | {APP_NAME}</title>
      </Helmet>

      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink">
          Book Consultation with Dr. {doctor.user?.name}
        </h1>
        <p className="text-sm text-ink-muted">
          {doctor.specialization} &bull; Fee:{' '}
          <span className="font-mono font-semibold text-ink">
            {formatCurrency(doctor.consultationFee)}
          </span>
        </p>
      </div>

      <Stepper steps={STEPS} currentStep={step} />

      <Card className="p-6">
        {step === 0 ? (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">1. Choose an Appointment Slot</h2>
            <SlotPicker
              doctorId={doctorId}
              date={date}
              onDateChange={(d) => {
                setDate(d);
                setSelectedSlot(null);
              }}
              selectedSlot={selectedSlot}
              onSelectSlot={setSelectedSlot}
            />
            <div className="flex justify-end pt-3">
              <Button disabled={!selectedSlot} onClick={() => setStep(1)}>
                Next: Consultation Details
              </Button>
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">2. Reason &amp; Consultation Mode</h2>
            {familyMembers.length > 0 ? (
              <Select
                label="Booking for"
                value={forMember}
                onChange={(e) => setForMember(e.target.value)}
                options={[
                  { value: '', label: 'Myself' },
                  ...familyMembers.map((m) => ({
                    value: m._id,
                    label: `${m.name} (${m.relation})`,
                  })),
                ]}
              />
            ) : null}
            <Select
              label="Consultation mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              options={[
                { value: 'video', label: 'Video Call (HD / Adaptive)' },
                { value: 'audio', label: 'Audio Only (Low Bandwidth)' },
              ]}
            />
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Textarea
                  label="Primary reason / complaint"
                  required
                  rows={3}
                  placeholder="e.g. Uncontrolled morning blood sugar and dizziness for 1 week"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <VoiceInputButton
                label="Dictate consultation reason"
                onTranscript={(txt) => setReason((prev) => `${prev} ${txt}`.trim())}
              />
            </div>
            <Input
              label="Symptoms (comma-separated, optional)"
              placeholder="fatigue, blurred vision, thirst"
              value={symptomsText}
              onChange={(e) => setSymptomsText(e.target.value)}
            />
            <div className="flex justify-between pt-3">
              <Button variant="outline" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button disabled={reason.trim().length < 3} onClick={() => setStep(2)}>
                Next: Record Sharing Consent
              </Button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 text-primary-700 dark:text-primary-400"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  3. Choose Records to Share (Consent)
                </h2>
                <p className="text-xs text-ink-muted">
                  Consent automatically expires 30 days after your appointment and can be revoked
                  anytime.
                </p>
              </div>
            </div>

            <Select
              label="Sharing scope"
              value={shareScope}
              onChange={(e) => setShareScope(e.target.value)}
              options={[
                { value: 'all', label: 'Share all my medical records' },
                { value: 'records', label: 'Select specific records only' },
                { value: 'none', label: 'Do not share records right now' },
              ]}
            />

            {shareScope === 'records' ? (
              <div className="max-h-60 space-y-2 overflow-y-auto rounded-md border border-line bg-surface-muted/40 p-3">
                {records.length === 0 ? (
                  <p className="text-xs text-ink-muted">You have not uploaded any records yet.</p>
                ) : (
                  records.map((r) => (
                    <label
                      key={r._id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md p-2 text-sm text-ink hover:bg-surface-muted"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRecordIds.includes(r._id)}
                        onChange={() => toggleRecord(r._id)}
                      />
                      <span>{r.title}</span>
                    </label>
                  ))
                )}
              </div>
            ) : null}

            <div className="flex justify-between pt-3">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={() => setStep(3)}>Next: Review &amp; Pay</Button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              4. Review &amp; Complete Payment
            </h2>
            <div className="space-y-2 rounded-md border border-line bg-surface-muted p-4 text-sm text-ink">
              <p>
                <strong>Doctor:</strong> Dr. {doctor.user?.name} ({doctor.specialization})
              </p>
              <p>
                <strong>Slot:</strong> {new Date(selectedSlot.slotStart).toLocaleString()}
              </p>
              <p>
                <strong>Mode:</strong> {mode === 'video' ? 'Video Consultation' : 'Audio Only'}
              </p>
              <p>
                <strong>Reason:</strong> {reason}
              </p>
              <p>
                <strong>Total Fee:</strong>{' '}
                <span className="font-mono font-semibold">
                  {formatCurrency(doctor.consultationFee)}
                </span>
              </p>
            </div>
            <p className="text-xs text-ink-muted">
              Consultation fee is collected prior to booking confirmation. Cancellations made 4 or
              more hours before the scheduled start time receive an automatic full refund.
            </p>
            <div className="flex justify-between pt-3">
              <Button variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                loading={bookAndPayMutation.isPending}
                onClick={() => bookAndPayMutation.mutate()}
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                <span>Pay {formatCurrency(doctor.consultationFee)} &amp; Book</span>
              </Button>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="flex flex-col items-center space-y-3 py-6 text-center">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              className="h-12 w-12 text-pine-600 dark:text-primary-400"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="2.2" />
              <path
                d="M12.5 20.5L17.5 25.5L28 14.5"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h2 className="font-display text-xl font-bold text-ink">Consultation Booked!</h2>
            <p className="max-w-md text-sm text-ink-muted">
              Your appointment with Dr. {doctor.user?.name} is scheduled for{' '}
              {bookedAppointment ? new Date(bookedAppointment.slotStart).toLocaleString() : ''}.
              Once the doctor confirms, your AI pre-consultation brief will be prepared.
            </p>
            <div className="flex gap-3 pt-2">
              <Link to="/patient/appointments" className={buttonVariants()}>
                View My Appointments
              </Link>
              <Link to="/patient/dashboard" className={buttonVariants({ variant: 'outline' })}>
                Go to Dashboard
              </Link>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
