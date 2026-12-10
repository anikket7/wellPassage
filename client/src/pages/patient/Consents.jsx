import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { consentsApi } from '@/api/consents.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton, EmptyState } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

export default function Consents() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [revokeTarget, setRevokeTarget] = useState(null);

  const { data: consents = [], isLoading } = useQuery({
    queryKey: ['patient-consents'],
    queryFn: consentsApi.list,
  });

  const revokeMutation = useMutation({
    mutationFn: (id) => consentsApi.revoke(id),
    onSuccess: () => {
      toast.success('Consent revoked', 'Doctor access to those records has stopped immediately.');
      setRevokeTarget(null);
      queryClient.invalidateQueries({ queryKey: ['patient-consents'] });
      queryClient.invalidateQueries({ queryKey: ['patient-dashboard'] });
    },
    onError: (err) => toast.error('Revocation failed', err.response?.data?.message || err.message),
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Consent Controls | {APP_NAME}</title>
      </Helmet>

      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink">Consent Controls</h1>
        <p className="text-sm text-ink-muted">
          Doctors can only access medical records you authorize. You can revoke access anytime.
        </p>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : consents.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No consents granted yet"
          description="When you book a consultation and choose records to share, your active permissions appear here."
        />
      ) : (
        <div className="space-y-3">
          {consents.map((c) => {
            const isRevoked = Boolean(c.revokedAt);
            const isExpired = new Date(c.expiresAt) <= new Date();
            const status = isRevoked ? 'Revoked' : isExpired ? 'Expired' : 'Active';
            const variant = isRevoked ? 'danger' : isExpired ? 'neutral' : 'success';

            return (
              <Card key={c._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-semibold text-ink">
                      Dr. {c.doctor?.name || 'Specialist'}
                    </h2>
                    <Badge variant={variant}>{status}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Scope:{' '}
                    <strong className="text-ink">
                      {c.scope === 'all'
                        ? 'All Records'
                        : `${c.recordIds?.length || 0} selected record(s)`}
                    </strong>{' '}
                    &bull; Granted {formatDate(c.grantedAt)} &bull; Expires{' '}
                    {formatDate(c.expiresAt)}
                  </p>
                </div>

                {!isRevoked && !isExpired ? (
                  <Button variant="outline" size="sm" onClick={() => setRevokeTarget(c)}>
                    <ShieldOff
                      className="h-4 w-4 text-rose-700 dark:text-rose-400"
                      aria-hidden="true"
                    />
                    <span>Revoke Access</span>
                  </Button>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke doctor access?"
        description={`Dr. ${revokeTarget?.doctor?.name || ''} will immediately lose access to your shared medical records and AI brief queries.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRevokeTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={revokeMutation.isPending}
            onClick={() => revokeMutation.mutate(revokeTarget._id)}
          >
            Revoke Now
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
