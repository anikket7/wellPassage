import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { FileText, Grid, List, Plus } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { recordsApi } from '@/api/records.api';
import { patientApi } from '@/api/patient.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton, EmptyState } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Dialog } from '@/components/ui/Dialog';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { RecordCard } from '@/components/shared/RecordCard';

const RECORD_TYPES = [
  { value: '', label: 'All types' },
  { value: 'prescription', label: 'Prescription' },
  { value: 'lab_report', label: 'Lab Report' },
  { value: 'imaging', label: 'Imaging' },
  { value: 'discharge_summary', label: 'Discharge Summary' },
  { value: 'vaccination', label: 'Vaccination' },
  { value: 'other', label: 'Other' },
];

export default function PatientRecords() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [view, setView] = useState('grid');
  const [filters, setFilters] = useState({ type: '', q: '', tag: '' });
  const [uploadOpen, setUploadOpen] = useState(false);

  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('lab_report');
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tags, setTags] = useState('');
  const [forMember, setForMember] = useState('');
  const [progress, setProgress] = useState(0);

  const { data: profileData } = useQuery({
    queryKey: ['patient-profile'],
    queryFn: patientApi.getProfile,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['patient-records', filters],
    queryFn: () => recordsApi.list(filters),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      if (title.trim()) formData.append('title', title.trim());
      formData.append('type', type);
      formData.append('recordDate', recordDate);
      if (tags.trim()) formData.append('tags', tags.trim());
      if (forMember) formData.append('forMember', forMember);

      return recordsApi.upload(formData, (evt) => {
        if (evt.total) setProgress(Math.round((evt.loaded / evt.total) * 100));
      });
    },
    onSuccess: (created) => {
      toast.success('Records uploaded', `${created.length} file(s) added and queued for analysis.`);
      setUploadOpen(false);
      setFiles([]);
      setTitle('');
      setTags('');
      setProgress(0);
      queryClient.invalidateQueries({ queryKey: ['patient-records'] });
      queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
    },
    onError: (err) => {
      setProgress(0);
      toast.error('Upload failed', err.response?.data?.message || err.message);
    },
  });

  const records = data?.data?.records || [];
  const familyMembers = profileData?.profile?.familyMembers || [];

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Medical Records | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Medical Records</h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Upload, filter, and organize prescriptions, lab reports, and discharge summaries.
          </p>
        </div>
        <Button shape="pill" onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Upload Records</span>
        </Button>
      </div>

      {/* Filters + view toggle */}
      <div className="rounded-2xl bg-surface-muted p-4">
        <div className="grid items-end gap-3 sm:grid-cols-4">
          <Input
            label="Search"
            placeholder="Title, keyword, medicine..."
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          />
          <Select
            label="Record type"
            options={RECORD_TYPES}
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
          />
          <Input
            label="Tag"
            placeholder="e.g. diabetes"
            value={filters.tag}
            onChange={(e) => setFilters((f) => ({ ...f, tag: e.target.value }))}
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              variant={view === 'grid' ? 'primary' : 'outline'}
              size="sm"
              aria-label="Grid view"
              onClick={() => setView('grid')}
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={view === 'list' ? 'primary' : 'outline'}
              size="sm"
              aria-label="List view"
              onClick={() => setView('list')}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-rose-700 dark:text-rose-400">Failed to load records.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
            Retry
          </Button>
        </Card>
      ) : records.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No records found"
          description="Upload your medical PDFs or photos to keep them safe and searchable."
          action={<Button onClick={() => setUploadOpen(true)}>Upload Records</Button>}
        />
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((rec) => (
            <RecordCard key={rec._id} record={rec} view="grid" />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface-elevated">
          {records.map((rec) => (
            <RecordCard key={rec._id} record={rec} view="list" />
          ))}
        </div>
      )}

      <Dialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title="Upload Medical Records"
        description="PDF, JPG, or PNG files up to 10 MB each."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!files.length) return;
            uploadMutation.mutate();
          }}
          className="space-y-4"
        >
          <FileDropzone
            files={files}
            onChange={setFiles}
            progress={progress}
            uploading={uploadMutation.isPending}
          />

          <Input
            label="Title (optional for multi-file)"
            placeholder="e.g. Complete Blood Count - Oct 2026"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Document type"
              options={RECORD_TYPES.filter((t) => t.value)}
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
            <Input
              label="Record date"
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
            />
          </div>

          {familyMembers.length > 0 ? (
            <Select
              label="Patient / Family member"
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

          <Input
            label="Tags (comma-separated)"
            placeholder="diabetes, thyroid, annual-checkup"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!files.length} loading={uploadMutation.isPending}>
              Upload {files.length ? `(${files.length})` : ''}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
