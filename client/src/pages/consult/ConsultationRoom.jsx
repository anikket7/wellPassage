import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { FileText, PhoneOff, Pill, Plus, Trash2, VideoOff } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { consultationsApi, prescriptionsApi } from '@/api/consultations.api';
import { appointmentsApi } from '@/api/appointments.api';
import { summariesApi } from '@/api/summaries.api';
import { Card, CardHeader, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { DisclaimerBanner } from '@/components/shared/DisclaimerBanner';

export default function ConsultationRoom() {
  const { appointmentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [audioOnly, setAudioOnly] = useState(searchParams.get('audioOnly') === 'true');
  const [notes, setNotes] = useState('');
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [diagnosisNote, setDiagnosisNote] = useState('');
  const [advice, setAdvice] = useState('');
  const [testsText, setTestsText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [meds, setMeds] = useState([
    { name: '', dose: '', frequency: 'OD', duration: '5 days', instructions: '' },
  ]);

  const { data: roomData, isLoading } = useQuery({
    queryKey: ['consult-room', appointmentId],
    queryFn: () => consultationsApi.getRoom(appointmentId),
  });

  const isDoctor = user?.role === 'doctor';

  const { data: briefData } = useQuery({
    queryKey: ['patient-brief', appointmentId],
    queryFn: () => summariesApi.getByAppointment(appointmentId),
    enabled: isDoctor && Boolean(roomData),
    retry: false,
  });

  useEffect(() => {
    if (roomData?.appointment?.doctorNotes) {
      setNotes(roomData.appointment.doctorNotes);
    }
  }, [roomData]);

  // Autosave notes every 2 seconds after typing when doctor
  useEffect(() => {
    if (!isDoctor || !roomData) return undefined;
    const timer = setTimeout(() => {
      if (notes !== (roomData.appointment.doctorNotes || '')) {
        consultationsApi.saveNotes(appointmentId, notes).catch(() => {});
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [notes, isDoctor, appointmentId, roomData]);

  const rxMutation = useMutation({
    mutationFn: () =>
      prescriptionsApi.create({
        appointmentId,
        diagnosisNote,
        medications: meds.filter((m) => m.name.trim()),
        advice,
        testsAdvised: testsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        followUpDate: followUpDate || null,
      }),
    onSuccess: () => {
      toast.success('Prescription issued to patient');
      setRxModalOpen(false);
    },
    onError: (err) =>
      toast.error('Prescription failed', err.response?.data?.message || err.message),
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      await appointmentsApi.complete(appointmentId, notes);
      if (followUpDate) {
        await appointmentsApi.createFollowUp(appointmentId, {
          slotStart: new Date(`${followUpDate}T10:00:00`).toISOString(),
        });
      }
    },
    onSuccess: () => {
      toast.success('Consultation completed');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
      navigate('/doctor/appointments');
    },
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!roomData)
    return (
      <p className="text-sm text-rose-700 dark:text-rose-400">Unable to join consultation room.</p>
    );

  const jitsiUrl = `https://${roomData.jitsiDomain || 'meet.jit.si'}/${encodeURIComponent(roomData.roomId)}#config.startWithVideoMuted=${audioOnly}&userInfo.displayName="${encodeURIComponent(roomData.displayName)}"`;

  const handleEndCall = async () => {
    await consultationsApi.sendJoinEvent(appointmentId, 'left').catch(() => {});
    navigate(isDoctor ? '/doctor/appointments' : '/patient/appointments');
  };

  return (
    <div className="space-y-4">
      <Helmet>
        <title>Consultation Room | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Live Consultation Room</h1>
          <p className="text-xs text-ink-muted">
            Room: {roomData.roomId} &bull; {audioOnly ? 'Audio-Only Mode' : 'Video Mode'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setAudioOnly((a) => !a)}>
            <VideoOff className="h-4 w-4" aria-hidden="true" />
            <span>{audioOnly ? 'Switch to Video' : 'Audio-Only Fallback'}</span>
          </Button>
          {isDoctor ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setRxModalOpen(true)}>
                <Pill className="h-4 w-4" aria-hidden="true" />
                <span>Write Prescription</span>
              </Button>
              <Button
                size="sm"
                loading={completeMutation.isPending}
                onClick={() => completeMutation.mutate()}
              >
                Complete Consultation
              </Button>
            </>
          ) : null}
          <Button variant="danger" size="sm" onClick={handleEndCall}>
            <PhoneOff className="h-4 w-4" aria-hidden="true" />
            <span>End Call</span>
          </Button>
        </div>
      </div>

      <div className={`grid gap-4 ${isDoctor ? 'lg:grid-cols-3' : ''}`}>
        <Card className={`p-0 overflow-hidden ${isDoctor ? 'lg:col-span-2' : ''}`}>
          <iframe
            title={`${APP_NAME} Jitsi Consultation`}
            src={jitsiUrl}
            allow="camera; microphone; fullscreen; display-capture"
            className="h-[52dvh] min-h-[280px] max-h-[640px] lg:h-[62dvh] w-full border-0 bg-[#111313]"
          />
        </Card>

        {isDoctor ? (
          <div className="space-y-4">
            <Card>
              <CardHeader title="Pre-Consultation Brief" />
              <DisclaimerBanner className="mb-3" />
              {briefData?.summary?.content ? (
                <div className="space-y-2 text-xs max-h-56 overflow-y-auto">
                  <p>
                    <strong>Complaint:</strong> {briefData.summary.content.chiefComplaint?.text}
                  </p>
                  {briefData.summary.content.abnormalFindings?.length ? (
                    <div>
                      <strong>Abnormal Labs:</strong>
                      <ul className="list-disc pl-4">
                        {briefData.summary.content.abnormalFindings.map((f, i) => (
                          <li key={i}>
                            {f.test}: {f.value} {f.unit} ({f.flag})
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {briefData.summary.content.currentMedications?.length ? (
                    <div>
                      <strong>Medications:</strong>
                      <ul className="list-disc pl-4">
                        {briefData.summary.content.currentMedications.map((m, i) => (
                          <li key={i}>
                            {m.name} {m.dose} {m.frequency}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-ink-muted">No consented records brief available.</p>
              )}
            </Card>

            <Card>
              <CardHeader title="Clinical Notes" description="Autosaves while you type." />
              <Textarea
                rows={6}
                placeholder="Observation, history taken during call..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full"
                onClick={() => setRxModalOpen(true)}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Issue Digital Prescription</span>
              </Button>
            </Card>
          </div>
        ) : null}
      </div>

      <Dialog
        open={rxModalOpen}
        onOpenChange={setRxModalOpen}
        title="Write Digital Prescription"
        className="max-w-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rxMutation.mutate();
          }}
          className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
        >
          <Textarea
            label="Diagnosis / Clinical Assessment"
            required
            rows={2}
            value={diagnosisNote}
            onChange={(e) => setDiagnosisNote(e.target.value)}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Medications</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setMeds((m) => [
                    ...m,
                    { name: '', dose: '', frequency: 'OD', duration: '5 days', instructions: '' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Drug</span>
              </Button>
            </div>
            {meds.map((m, idx) => (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
                <Input
                  placeholder="Medicine"
                  value={m.name}
                  onChange={(e) =>
                    setMeds((arr) =>
                      arr.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                    )
                  }
                  required
                />
                <Input
                  placeholder="Dose (500mg)"
                  value={m.dose}
                  onChange={(e) =>
                    setMeds((arr) =>
                      arr.map((x, i) => (i === idx ? { ...x, dose: e.target.value } : x))
                    )
                  }
                  required
                />
                <Input
                  placeholder="Freq (BD)"
                  value={m.frequency}
                  onChange={(e) =>
                    setMeds((arr) =>
                      arr.map((x, i) => (i === idx ? { ...x, frequency: e.target.value } : x))
                    )
                  }
                  required
                />
                <Input
                  placeholder="Duration"
                  value={m.duration}
                  onChange={(e) =>
                    setMeds((arr) =>
                      arr.map((x, i) => (i === idx ? { ...x, duration: e.target.value } : x))
                    )
                  }
                  required
                />
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Remove medication"
                  onClick={() => setMeds((arr) => arr.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4 text-rose-700 dark:text-rose-400" />
                </Button>
              </div>
            ))}
          </div>

          <Input
            label="Tests Advised (comma-separated)"
            placeholder="HbA1c, Lipid Profile"
            value={testsText}
            onChange={(e) => setTestsText(e.target.value)}
          />
          <Textarea
            label="Advice & Instructions"
            rows={2}
            value={advice}
            onChange={(e) => setAdvice(e.target.value)}
          />
          <Input
            label="Follow-up Date (optional)"
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
          />

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRxModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={rxMutation.isPending}>
              Issue Prescription
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
