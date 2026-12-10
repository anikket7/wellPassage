import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Download, Pill, Printer } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { prescriptionsApi } from '@/api/consultations.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton, EmptyState } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';

export function PrescriptionsList() {
  const { data: prescriptions = [], isLoading } = useQuery({
    queryKey: ['patient-prescriptions'],
    queryFn: prescriptionsApi.list,
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>My Prescriptions | {APP_NAME}</title>
      </Helmet>
      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink">Prescriptions</h1>
        <p className="text-sm text-ink-muted">
          Digital prescriptions issued by your specialists after consultations.
        </p>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : prescriptions.length === 0 ? (
        <EmptyState
          icon={Pill}
          title="No prescriptions yet"
          description="Prescriptions issued during or after a consultation will appear here."
        />
      ) : (
        <div className="space-y-3">
          {prescriptions.map((rx) => (
            <Card key={rx._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h2 className="font-display font-semibold text-ink">Dr. {rx.doctor?.name}</h2>
                <p className="text-xs text-ink-muted">
                  Issued {formatDate(rx.issuedAt)} &bull; {rx.medications?.length || 0}{' '}
                  medication(s)
                </p>
                <p className="mt-1 text-sm text-ink">{rx.diagnosisNote}</p>
              </div>
              <Link
                to={`/patient/prescriptions/${rx._id}`}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                View &amp; Download
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrescriptionDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const { data: rx, isLoading } = useQuery({
    queryKey: ['prescription-detail', id],
    queryFn: () => prescriptionsApi.getById(id),
  });

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await prescriptionsApi.downloadPdf(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prescription-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Download failed', err.response?.data?.message || err.message);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) return <Skeleton className="h-96" />;
  if (!rx)
    return <p className="text-sm text-rose-700 dark:text-rose-400">Prescription not found.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Helmet>
        <title>Prescription | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to="/patient/prescriptions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Prescriptions</span>
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </Button>
          <Button size="sm" loading={downloading} onClick={handleDownload}>
            <Download className="h-4 w-4" />
            <span>Download PDF</span>
          </Button>
        </div>
      </div>

      <Card className="space-y-6 p-8">
        <div className="flex flex-wrap justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="font-display text-xl font-bold text-primary-700 dark:text-primary-400">
              {APP_NAME}
            </p>
            <p className="text-xs text-ink-muted">Digital Teleconsultation Prescription</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold text-ink">Dr. {rx.doctor?.name}</p>
            <p className="text-xs text-ink-muted">Issued: {formatDate(rx.issuedAt)}</p>
          </div>
        </div>

        <div className="text-sm text-ink">
          <p>
            <strong>Patient:</strong> {rx.patient?.name}
          </p>
          <p className="mt-2">
            <strong>Assessment:</strong> {rx.diagnosisNote}
          </p>
        </div>

        <div>
          <h2 className="mb-2 font-display text-sm font-semibold text-ink-muted">Rx Medications</h2>
          <div
            role="region"
            aria-label="Prescription medications table"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[420px] border-collapse text-left text-sm">
              <thead className="border-b border-line text-xs font-semibold text-ink-muted">
                <tr>
                  <th className="py-2">Medicine</th>
                  <th className="py-2">Dose</th>
                  <th className="py-2">Frequency</th>
                  <th className="py-2">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink">
                {(rx.medications || []).map((m, i) => (
                  <tr key={i}>
                    <td className="py-2 font-medium">{m.name}</td>
                    <td className="py-2 tabular-nums">{m.dose}</td>
                    <td className="py-2">{m.frequency}</td>
                    <td className="py-2 tabular-nums">{m.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {rx.testsAdvised?.length ? (
          <div className="text-sm">
            <strong>Tests Advised:</strong> {rx.testsAdvised.join(', ')}
          </div>
        ) : null}

        {rx.advice ? (
          <div className="text-sm">
            <strong>Advice:</strong> {rx.advice}
          </div>
        ) : null}

        {rx.followUpDate ? (
          <div className="text-sm">
            <strong>Follow-up Recommended:</strong> {formatDate(rx.followUpDate)}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
