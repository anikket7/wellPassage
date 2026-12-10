import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Mic, MicOff, PhoneCall, Video, VideoOff, Wifi } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { consultationsApi } from '@/api/consultations.api';
import { useSocket } from '@/context/SocketContext';
import { useTheme } from '@/context/ThemeContext';
import { Card, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';

export default function WaitingRoom() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { lowBandwidth, setLowBandwidth } = useTheme();
  const videoRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [deviceStatus, setDeviceStatus] = useState('checking');
  const [camOn, setCamOn] = useState(!lowBandwidth);
  const [micOn, setMicOn] = useState(true);
  const [peerPresent, setPeerPresent] = useState(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['consult-room', appointmentId],
    queryFn: () => consultationsApi.getRoom(appointmentId),
    retry: false,
  });

  useEffect(() => {
    let mediaStream = null;
    if (!navigator.mediaDevices?.getUserMedia) {
      setDeviceStatus('unavailable');
      return undefined;
    }
    navigator.mediaDevices
      .getUserMedia({ video: camOn, audio: true })
      .then((s) => {
        mediaStream = s;
        setStream(s);
        setDeviceStatus('ready');
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      })
      .catch(() => {
        setDeviceStatus('denied');
      });

    return () => {
      mediaStream?.getTracks().forEach((t) => t.stop());
    };
  }, [camOn]);

  useEffect(() => {
    if (!data?.roomId) return undefined;
    consultationsApi.sendJoinEvent(appointmentId, 'joined').catch(() => {});
    if (socket) {
      socket.emit('room:join', { roomId: data.roomId });
      const handler = (ev) => {
        setPeerPresent(ev);
      };
      socket.on('room:presence', handler);
      return () => {
        socket.off('room:presence', handler);
      };
    }
    return undefined;
  }, [data?.roomId, appointmentId, socket]);

  const toggleMic = () => {
    stream?.getAudioTracks().forEach((t) => {
      t.enabled = !micOn;
    });
    setMicOn((m) => !m);
  };

  if (isLoading) return <Skeleton className="h-96" />;

  if (isError) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">Waiting Room Unavailable</h1>
        <p className="text-sm text-rose-700 dark:text-rose-400">
          {error?.response?.data?.message || 'Consultation room is not open yet.'}
        </p>
        <Link to="/" className={buttonVariants({ variant: 'outline' })}>
          Back to Dashboard
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Helmet>
        <title>Waiting Room | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Consultation Waiting Room</h1>
          <p className="text-sm text-ink-muted">
            Check your camera and microphone before entering the consultation.
          </p>
        </div>
        {peerPresent?.status === 'joined' ? (
          <Badge variant="success">
            {peerPresent.role === 'doctor' ? 'Doctor has joined' : 'Patient is in waiting room'}
          </Badge>
        ) : (
          <Badge variant="info">Waiting for participant...</Badge>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex min-h-[260px] flex-col items-center justify-center bg-[#111313] p-4 text-white">
          {deviceStatus === 'ready' && camOn ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-60 w-full rounded-md object-cover"
            />
          ) : (
            <div className="space-y-2 p-6 text-center">
              <VideoOff className="mx-auto h-10 w-10 text-neutral-400" aria-hidden="true" />
              <p className="text-sm text-neutral-300">
                {deviceStatus === 'denied'
                  ? 'Camera/mic permission blocked in browser. You can still join in audio-only or check permissions.'
                  : !camOn
                    ? 'Camera disabled (Audio-only mode active)'
                    : 'Preparing device preview...'}
              </p>
            </div>
          )}

          <div className="mt-4 flex gap-3">
            <Button variant="secondary" size="sm" onClick={toggleMic}>
              {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              <span>{micOn ? 'Mic On' : 'Mic Muted'}</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setCamOn((c) => !c)}>
              {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              <span>{camOn ? 'Cam On' : 'Cam Off'}</span>
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-4 p-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-ink">Session Details</h2>
            <p className="text-sm text-ink-muted">
              <strong className="text-ink">Patient:</strong> {data.appointment.patient?.name}
            </p>
            <p className="text-sm text-ink-muted">
              <strong className="text-ink">Doctor:</strong> Dr. {data.appointment.doctor?.name}
            </p>
            <p className="text-sm text-ink-muted">
              <strong className="text-ink">Scheduled:</strong>{' '}
              {new Date(data.appointment.slotStart).toLocaleString()}
            </p>

            <div className="space-y-2 rounded-md border border-line bg-surface-muted/50 p-3 text-xs">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <Wifi
                  className="h-4 w-4 text-primary-700 dark:text-primary-400"
                  aria-hidden="true"
                />
                <span>Low-Bandwidth Tip</span>
              </div>
              <p className="text-ink-muted">
                If your mobile connection is unstable, switch to Audio-Only mode for clearer voice.
              </p>
              <label className="flex cursor-pointer items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={lowBandwidth}
                  onChange={(e) => {
                    setLowBandwidth(e.target.checked);
                    if (e.target.checked) setCamOn(false);
                  }}
                />
                <span>Use audio-only / low-bandwidth mode</span>
              </label>
            </div>
          </div>

          <Button
            size="lg"
            onClick={() => navigate(`/consult/${appointmentId}/room?audioOnly=${!camOn}`)}
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>Enter Consultation Room</span>
          </Button>
        </Card>
      </div>
    </div>
  );
}
