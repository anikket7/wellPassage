import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Eye } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { adminApi } from '@/api/admin.api';
import { useToast } from '@/context/ToastContext';
import { Skeleton, EmptyState } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Dialog, Drawer } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';

export default function DoctorQueue() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  const { data: doctors = [], isLoading } = useQuery({
    queryKey: ['admin-doctors', statusFilter],
    queryFn: () => adminApi.getDoctors(statusFilter),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, status, reason }) =>
      adminApi.verifyDoctor(id, { status, rejectionReason: reason }),
    onSuccess: (_, vars) => {
      toast.success(`Doctor ${vars.status}`);
      setRejectTarget(null);
      setRejectionReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => toast.error('Action failed', err.response?.data?.message || err.message),
  });

  const openDocument = async (doctorId, idx, title) => {
    try {
      const blob = await adminApi.getDoctorDocBlob(doctorId, idx);
      const url = URL.createObjectURL(blob);
      setPreviewDoc({ title, url, type: blob.type });
    } catch {
      toast.error('Unable to load document preview');
    }
  };

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Doctor Verification Queue | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Doctor Verification Queue
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Review registration numbers and uploaded medical license proofs.
          </p>
        </div>
        <div className="w-48">
          <Select
            label="Filter status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'all', label: 'All' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : doctors.length === 0 ? (
        <EmptyState title="No doctors in this queue" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface-elevated divide-y divide-line">
          {doctors.map((d) => (
            <div
              key={d._id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-surface-muted/35"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-semibold text-ink">Dr. {d.user?.name}</h2>
                  <Badge
                    variant={
                      d.verificationStatus === 'approved'
                        ? 'success'
                        : d.verificationStatus === 'rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {d.verificationStatus}
                  </Badge>
                </div>
                <p className="text-sm text-ink-muted">
                  {d.specialization} &bull; License:{' '}
                  <strong className="font-mono text-xs text-ink">
                    {d.licenseNumber || 'Not provided'}
                  </strong>{' '}
                  ({d.registrationCouncil || 'Council not listed'})
                </p>
                {d.verificationStatus === 'rejected' && d.rejectionReason ? (
                  <p className="text-xs text-rose-700 dark:text-rose-400">
                    Reason: {d.rejectionReason}
                  </p>
                ) : null}
                {d.documents?.length ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {d.documents.map((doc, idx) => (
                      <Button
                        key={idx}
                        variant="outline"
                        size="sm"
                        onClick={() => openDocument(d._id, idx, doc.title)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{doc.title}</span>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">No license documents uploaded.</p>
                )}
              </div>

              <div className="flex gap-2">
                {d.verificationStatus !== 'approved' ? (
                  <Button
                    size="sm"
                    onClick={() => verifyMutation.mutate({ id: d._id, status: 'approved' })}
                  >
                    Approve
                  </Button>
                ) : null}
                {d.verificationStatus !== 'rejected' ? (
                  <Button variant="danger" size="sm" onClick={() => setRejectTarget(d)}>
                    Reject
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(o) => !o && setRejectTarget(null)}
        title={`Reject Dr. ${rejectTarget?.user?.name || ''}?`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyMutation.mutate({
              id: rejectTarget._id,
              status: 'rejected',
              reason: rejectionReason,
            });
          }}
          className="space-y-4"
        >
          <Input
            label="Reason for rejection (emailed to doctor)"
            required
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Registration certificate is unreadable..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={verifyMutation.isPending}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Dialog>

      <Drawer
        open={Boolean(previewDoc)}
        onOpenChange={(o) => {
          if (!o && previewDoc?.url) {
            URL.revokeObjectURL(previewDoc.url);
            setPreviewDoc(null);
          }
        }}
        title={previewDoc?.title || 'License Document'}
      >
        {previewDoc?.url ? (
          previewDoc.type === 'application/pdf' ? (
            <iframe
              title="License proof"
              src={previewDoc.url}
              className="h-[520px] w-full rounded-md border border-line bg-surface-muted"
            />
          ) : (
            <img
              src={previewDoc.url}
              alt="License proof"
              className="max-h-[520px] w-full rounded-md border border-line bg-surface-muted object-contain"
            />
          )
        ) : null}
      </Drawer>
    </div>
  );
}
