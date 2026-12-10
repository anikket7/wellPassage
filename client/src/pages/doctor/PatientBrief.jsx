import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Flag,
  MessageSquare,
  Printer,
  RefreshCw,
  Send,
} from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { summariesApi } from '@/api/summaries.api';
import { recordsApi } from '@/api/records.api';
import { useToast } from '@/context/ToastContext';
import { Card, CardHeader, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Drawer, Dialog } from '@/components/ui/Dialog';
import { DisclaimerBanner } from '@/components/shared/DisclaimerBanner';
import { SourceLink } from '@/components/shared/SourceLink';

export default function PatientBrief() {
  const { appointmentId } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [drawerChunk, setDrawerChunk] = useState(null);
  const [recordBlobUrl, setRecordBlobUrl] = useState(null);
  const [recordMime, setRecordMime] = useState('');
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [feedbackReason, setFeedbackReason] = useState('');
  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState([]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['patient-brief', appointmentId],
    queryFn: () => summariesApi.getByAppointment(appointmentId),
    refetchInterval: (q) => (q.state.data?.summary?.status === 'generating' ? 3000 : false),
  });

  const regenerateMutation = useMutation({
    mutationFn: () => summariesApi.regenerate(appointmentId),
    onSuccess: () => {
      toast.success('Brief updated');
      queryClient.invalidateQueries({ queryKey: ['patient-brief', appointmentId] });
    },
    onError: (err) =>
      toast.error('Regeneration failed', err.response?.data?.message || err.message),
  });

  const feedbackMutation = useMutation({
    mutationFn: () =>
      summariesApi.submitFeedback(data.summary._id, {
        itemPath: feedbackTarget,
        reason: feedbackReason || 'Marked inaccurate by clinician',
      }),
    onSuccess: () => {
      toast.success('Feedback logged');
      setFeedbackTarget(null);
      setFeedbackReason('');
      queryClient.invalidateQueries({ queryKey: ['patient-brief', appointmentId] });
    },
  });

  const askMutation = useMutation({
    mutationFn: (qText) =>
      summariesApi.askQuestion(data.appointment.patient._id || data.appointment.patient, qText),
    onSuccess: (res, qText) => {
      setQaHistory((prev) => [...prev, { question: qText, ...res }]);
      setQuestion('');
    },
    onError: (err) => toast.error('Query failed', err.response?.data?.message || err.message),
  });

  const openSourceDrawer = async (chunkId) => {
    const chunk = (data?.chunks || []).find((c) => String(c._id) === String(chunkId));
    if (!chunk) {
      toast.info('Source chunk details unavailable');
      return;
    }
    setDrawerChunk(chunk);
    if (recordBlobUrl) {
      URL.revokeObjectURL(recordBlobUrl);
      setRecordBlobUrl(null);
    }
    const recId = chunk.record?._id || chunk.record;
    if (recId) {
      try {
        const blob = await recordsApi.getFileBlob(recId);
        setRecordMime(chunk.record?.mimeType || blob.type);
        setRecordBlobUrl(URL.createObjectURL(blob));
      } catch {
        setRecordBlobUrl(null);
      }
    }
  };

  const handleExportPdf = async () => {
    try {
      const blob = await summariesApi.exportPdf(appointmentId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `patient-brief-${appointmentId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Export failed', err.response?.data?.message || err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="space-y-3 p-8 text-center">
        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
          {error?.response?.data?.message || 'Unable to load patient brief.'}
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </Card>
    );
  }

  const { summary, appointment } = data;
  const content = summary?.content || {};

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Pre-Consultation AI Brief | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#161618] px-6 py-5 text-white no-print">
        <div className="flex items-center gap-3.5">
          <Link
            to="/doctor/appointments"
            className="rounded-md border border-white/25 bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
            aria-label="Back to appointments"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">Pre-Consultation Brief</h1>
            <p className="mt-0.5 font-mono text-xs text-[#C6DFD7]">
              Slot: {new Date(appointment.slotStart).toLocaleString()} &bull; Status:{' '}
              <strong className="text-white">{summary.status}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            loading={regenerateMutation.isPending}
            onClick={() => regenerateMutation.mutate()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Regenerate</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            onClick={handleExportPdf}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export PDF</span>
          </Button>
          <Link
            to={`/consult/${appointmentId}/waiting`}
            className="inline-flex min-h-[36px] items-center justify-center rounded-md bg-white px-3.5 text-xs font-semibold text-botanical hover:bg-[#E8F1EE] transition-colors"
          >
            Start Call
          </Link>
        </div>
      </div>

      <DisclaimerBanner />

      {summary.status === 'failed' ? (
        <Card className="border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/30">
          <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
            Summary generation failed: {summary.errorMessage || 'Temporary service error.'}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() => regenerateMutation.mutate()}
          >
            Retry Generation
          </Button>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Chief Complaint */}
          <Card>
            <CardHeader title="Chief Complaint (Patient Stated)" />
            <p className="text-sm font-medium text-ink">
              {content.chiefComplaint?.text || appointment.reason}
            </p>
          </Card>

          {/* Abnormal Findings */}
          <Card>
            <CardHeader title="Abnormal Lab Findings" />
            {!content.abnormalFindings?.length ? (
              <p className="text-sm text-ink-muted">
                No abnormal findings cited in shared records.
              </p>
            ) : (
              <div className="space-y-2.5">
                {content.abnormalFindings.map((item, idx) => (
                  <div
                    key={`${item.test}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-muted/40 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {item.test}:{' '}
                        <span className="tabular-nums text-rose-700 dark:text-rose-400">
                          {item.value} {item.unit}
                        </span>
                      </p>
                      <p className="text-xs text-ink-muted">Date: {item.date || 'Not specified'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.flag === 'high' ? 'danger' : 'warning'}>
                        {item.flag.toUpperCase()}
                      </Badge>
                      {item.sources?.map((sid) => (
                        <SourceLink
                          key={sid}
                          label="Source"
                          onClick={() => openSourceDrawer(sid)}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setFeedbackTarget(`abnormalFindings[${idx}]`)}
                        aria-label={`Mark ${item.test} incorrect`}
                        className="rounded p-1 text-ink-muted hover:text-rose-700 dark:hover:text-rose-400 no-print"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Medications Table */}
          <Card>
            <CardHeader title="Medications Mentioned in Records" />
            {!content.currentMedications?.length ? (
              <p className="text-sm text-ink-muted">
                No medications extracted from shared records.
              </p>
            ) : (
              <div
                role="region"
                aria-label="Medications table"
                tabIndex={0}
                className="overflow-x-auto"
              >
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-xs font-semibold text-ink-muted">
                    <tr>
                      <th className="py-2 pr-3">Medication</th>
                      <th className="py-2 pr-3">Dose</th>
                      <th className="py-2 pr-3">Frequency</th>
                      <th className="py-2">Sources</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {content.currentMedications.map((m, idx) => (
                      <tr key={`${m.name}-${idx}`}>
                        <td className="py-2.5 pr-3 font-medium text-ink">{m.name}</td>
                        <td className="py-2.5 pr-3 tabular-nums text-ink">{m.dose || '—'}</td>
                        <td className="py-2.5 pr-3 text-ink-muted">{m.frequency || '—'}</td>
                        <td className="flex items-center gap-1.5 py-2.5">
                          {m.sources?.map((sid) => (
                            <SourceLink
                              key={sid}
                              label="Source"
                              onClick={() => openSourceDrawer(sid)}
                            />
                          ))}
                          <button
                            type="button"
                            onClick={() => setFeedbackTarget(`currentMedications[${idx}]`)}
                            aria-label={`Mark ${m.name} incorrect`}
                            className="rounded p-1 text-ink-muted hover:text-rose-700 dark:hover:text-rose-400 no-print"
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Allergies & Past History & Timeline */}
          <Card>
            <CardHeader title="Past History, Allergies & Timeline" />
            <div className="space-y-4 text-sm">
              <div>
                <h3 className="mb-1.5 font-sans text-xs font-semibold text-ink-muted">Allergies</h3>
                {content.allergies?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {content.allergies.map((a, i) => (
                      <div key={i} className="inline-flex items-center gap-1.5">
                        <Badge variant="danger">{a.text}</Badge>
                        {a.sources?.[0] ? (
                          <SourceLink label="Src" onClick={() => openSourceDrawer(a.sources[0])} />
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-ink-muted">None documented in shared chunks.</p>
                )}
              </div>

              <div>
                <h3 className="mb-1.5 font-sans text-xs font-semibold text-ink-muted">Timeline</h3>
                {content.timeline?.length ? (
                  <ul className="space-y-2">
                    {content.timeline.map((t, i) => (
                      <li key={i} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ink">
                          <strong className="tabular-nums">{t.date || 'Undated'}:</strong> {t.event}
                        </span>
                        {t.sources?.[0] ? (
                          <SourceLink
                            label="Source"
                            onClick={() => openSourceDrawer(t.sources[0])}
                          />
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-ink-muted">No timeline entries.</p>
                )}
              </div>
            </div>
          </Card>

          {/* Conflicts & Missing Info */}
          {content.conflicts?.length > 0 || content.missingInfo?.length > 0 ? (
            <Card className="border-signal-100 bg-signal-50 text-signal-800 dark:border-signal-700 dark:bg-signal-800/30 dark:text-amber-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-signal-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <div className="space-y-2 text-sm">
                  <h2 className="font-display font-semibold text-ink">
                    Conflicts &amp; Missing Information
                  </h2>
                  {content.conflicts?.map((c, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <span>&bull; {c.text}</span>
                      {c.sources?.map((sid) => (
                        <SourceLink
                          key={sid}
                          label="Source"
                          onClick={() => openSourceDrawer(sid)}
                        />
                      ))}
                    </div>
                  ))}
                  {content.missingInfo?.map((m, i) => (
                    <p key={i} className="text-xs opacity-90">
                      Missing: {m}
                    </p>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}
        </div>

        {/* Clinical Q&A Panel */}
        <Card className="flex h-fit flex-col no-print">
          <CardHeader
            title="Ask Patient Records (RAG Q&A)"
            description="Answers are strictly retrieved from consented records with citations."
          />
          <div className="mb-4 max-h-96 space-y-3 overflow-y-auto">
            {qaHistory.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-xs text-ink-muted">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Ask e.g. &ldquo;What was the patient’s last creatinine or HbA1c?&rdquo;</span>
              </div>
            ) : (
              qaHistory.map((item, i) => (
                <div
                  key={i}
                  className="space-y-2 rounded-md border border-line bg-surface-muted p-3 text-xs"
                >
                  <p className="font-semibold text-ink">Q: {item.question}</p>
                  <p className="whitespace-pre-wrap text-ink-muted">{item.answer}</p>
                  {item.sources?.length ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.sources.map((s) => (
                        <SourceLink
                          key={s.chunkId}
                          label={`p.${s.page}`}
                          onClick={() => openSourceDrawer(s.chunkId)}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim().length < 3) return;
              askMutation.mutate(question.trim());
            }}
            className="flex gap-2"
          >
            <Input
              placeholder="Ask about labs, meds, allergies..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <Button type="submit" size="sm" loading={askMutation.isPending} aria-label="Ask">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </div>

      {/* Source Inspection Drawer */}
      <Drawer
        open={Boolean(drawerChunk)}
        onOpenChange={(o) => {
          if (!o) {
            setDrawerChunk(null);
            if (recordBlobUrl) URL.revokeObjectURL(recordBlobUrl);
            setRecordBlobUrl(null);
          }
        }}
        title={drawerChunk?.record?.title || 'Source Record'}
        description={`Type: ${drawerChunk?.docType || ''} • Page ${drawerChunk?.page || 1} • Date: ${formatDate(drawerChunk?.docDate)}`}
      >
        <div className="space-y-4">
          <div className="rounded-md border border-line bg-surface-muted p-3 text-xs">
            <p className="mb-1 font-semibold text-ink">Extracted Chunk Text</p>
            <p className="whitespace-pre-wrap text-ink-muted">{drawerChunk?.text}</p>
          </div>
          {recordBlobUrl ? (
            recordMime === 'application/pdf' ? (
              <iframe
                title="Source document"
                src={recordBlobUrl}
                className="h-96 w-full rounded-md border border-line"
              />
            ) : (
              <img
                src={recordBlobUrl}
                alt="Source document"
                className="max-h-96 w-full rounded-md border border-line object-contain bg-surface-muted"
              />
            )
          ) : (
            <p className="text-xs text-ink-muted">
              Original document preview loading or unavailable.
            </p>
          )}
        </div>
      </Drawer>

      {/* Mark Incorrect Feedback Dialog */}
      <Dialog
        open={Boolean(feedbackTarget)}
        onOpenChange={(o) => !o && setFeedbackTarget(null)}
        title="Flag Summary Item as Incorrect"
        description={`Item: ${feedbackTarget}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            feedbackMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="What is inaccurate?"
            placeholder="Dose mismatch, date off by 1 day..."
            value={feedbackReason}
            onChange={(e) => setFeedbackReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setFeedbackTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={feedbackMutation.isPending}>
              Submit Feedback
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
