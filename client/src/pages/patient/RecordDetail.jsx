import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, RefreshCw, Trash2 } from 'lucide-react';
import { APP_NAME, RECORD_STATUS_BADGES } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { recordsApi } from '@/api/records.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Dialog } from '@/components/ui/Dialog';

const TYPE_OPTIONS = [
  { value: 'prescription', label: 'Prescription' },
  { value: 'lab_report', label: 'Lab Report' },
  { value: 'imaging', label: 'Imaging' },
  { value: 'discharge_summary', label: 'Discharge Summary' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'other', label: 'Other' },
];

export default function RecordDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [fileObjectUrl, setFileObjectUrl] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const {
    data: record,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['record-detail', id],
    queryFn: () => recordsApi.getById(id),
    refetchInterval: (query) => {
      const status = query.state.data?.processingStatus;
      return status === 'uploaded' || status === 'processing' ? 4000 : false;
    },
  });

  const [title, setTitle] = useState('');
  const [type, setType] = useState('other');
  const [recordDate, setRecordDate] = useState('');
  const [tagsText, setTagsText] = useState('');

  useEffect(() => {
    if (!record) return;
    setTitle(record.title || '');
    setType(record.type || 'other');
    setRecordDate(record.recordDate ? new Date(record.recordDate).toISOString().slice(0, 10) : '');
    setTagsText((record.tags || []).join(', '));
  }, [record]);

  useEffect(() => {
    let url = null;
    let active = true;
    recordsApi
      .getFileBlob(id)
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setFileObjectUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  const updateMutation = useMutation({
    mutationFn: () =>
      recordsApi.update(id, {
        title,
        type,
        recordDate,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      toast.success('Record updated');
      queryClient.invalidateQueries({ queryKey: ['record-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['patient-records'] });
    },
    onError: (err) => toast.error('Update failed', err.response?.data?.message || err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => recordsApi.remove(id),
    onSuccess: () => {
      toast.success('Record deleted');
      queryClient.invalidateQueries({ queryKey: ['patient-records'] });
      navigate('/patient/records');
    },
    onError: (err) => toast.error('Delete failed', err.response?.data?.message || err.message),
  });

  const reprocessMutation = useMutation({
    mutationFn: () => recordsApi.reprocess(id),
    onSuccess: () => {
      toast.info('Reprocessing queued');
      queryClient.invalidateQueries({ queryKey: ['record-detail', id] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (isError || !record) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-700 dark:text-rose-400">Unable to load record.</p>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
          Retry
        </Button>
      </Card>
    );
  }

  const badge = RECORD_STATUS_BADGES[record.processingStatus] || RECORD_STATUS_BADGES.uploaded;

  return (
    <div className="space-y-6">
      <Helmet>
        <title>
          {record.title} | {APP_NAME}
        </title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div className="flex items-center gap-3">
          <Link
            to="/patient/records"
            aria-label="Back to records"
            className="rounded-md border border-line bg-surface-elevated p-2 text-ink hover:bg-surface-muted transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-ink">{record.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>{formatDate(record.recordDate)}</span>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            loading={reprocessMutation.isPending}
            onClick={() => reprocessMutation.mutate()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Reprocess</span>
          </Button>
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {record.processingStatus === 'failed' ? (
        <div
          role="alert"
          className="rounded-md border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
        >
          Processing encountered an issue:{' '}
          {record.processingError || 'Please click Reprocess to try again.'}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-display text-sm font-semibold text-ink">Original Document</h2>
          {!fileObjectUrl ? (
            <Skeleton className="h-96" />
          ) : record.mimeType === 'application/pdf' ? (
            <iframe
              title={record.title}
              src={fileObjectUrl}
              className="h-[480px] w-full rounded-md border border-line"
            />
          ) : (
            <img
              src={fileObjectUrl}
              alt={record.title}
              className="max-h-[480px] w-full rounded-md border border-line bg-surface-muted object-contain"
            />
          )}
        </Card>

        <Card>
          <Tabs defaultValue="extracted">
            <TabsList>
              <TabsTrigger value="extracted">Extracted Data</TabsTrigger>
              <TabsTrigger value="ocr">OCR Text</TabsTrigger>
              <TabsTrigger value="edit">Edit Metadata</TabsTrigger>
            </TabsList>

            <TabsContent value="extracted" className="mt-4 space-y-3 text-sm">
              {record.extractedData ? (
                <pre className="max-h-96 overflow-auto rounded-md border border-line bg-surface-muted p-4 font-mono text-xs text-ink">
                  {JSON.stringify(record.extractedData, null, 2)}
                </pre>
              ) : (
                <p className="text-ink-muted">
                  Structured medical fields will appear here once AI extraction completes.
                </p>
              )}
            </TabsContent>

            <TabsContent value="ocr" className="mt-4">
              {record.ocrText ? (
                <pre className="max-h-96 whitespace-pre-wrap overflow-auto rounded-md border border-line bg-surface-muted p-4 font-mono text-xs text-ink">
                  {record.ocrText}
                </pre>
              ) : (
                <p className="text-sm text-ink-muted">OCR text not yet available.</p>
              )}
            </TabsContent>

            <TabsContent value="edit" className="mt-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateMutation.mutate();
                }}
                className="space-y-4"
              >
                <Input
                  label="Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
                <Select
                  label="Type"
                  options={TYPE_OPTIONS}
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                />
                <Input
                  label="Record Date"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
                <Input
                  label="Tags (comma-separated)"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
                <Button type="submit" loading={updateMutation.isPending}>
                  Save Changes
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      <Dialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete medical record?"
        description="This permanently removes the file and its indexed chunks. Any doctor consent pointing to this record will no longer surface it."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            Delete Permanently
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
