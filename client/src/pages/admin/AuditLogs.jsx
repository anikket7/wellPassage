import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Download } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { adminApi } from '@/api/admin.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DataTable } from '@/components/ui/DataTable';

export default function AuditLogs() {
  const toast = useToast();
  const [filters, setFilters] = useState({ actor: '', action: '', patient: '', from: '', to: '' });

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['admin-audit-logs', filters],
    queryFn: () => adminApi.getAuditLogs(filters),
  });

  const handleExportCsv = async () => {
    try {
      const blob = await adminApi.exportAuditCsv(filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audit-logs.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to export audit CSV');
    }
  };

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Audit Logs | {APP_NAME}</title>
      </Helmet>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Immutable Audit Logs</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Append-only log of authentication, consent, record access, and clinical actions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportCsv}>
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="Actor (email, name, ID)"
            placeholder="admin@example.com"
            value={filters.actor}
            onChange={(e) => setFilters((f) => ({ ...f, actor: e.target.value }))}
          />
          <Input
            label="Action filter"
            placeholder="CONSENT, RECORD..."
            value={filters.action}
            onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))}
          />
          <Input
            label="Patient (email, name, ID)"
            placeholder="patient@example.com"
            value={filters.patient}
            onChange={(e) => setFilters((f) => ({ ...f, patient: e.target.value }))}
          />
          <Input
            label="From date"
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
          />
          <Input
            label="To date"
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
          />
        </div>
      </Card>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <DataTable
          caption="Audit log entries"
          data={logs}
          columns={[
            {
              key: 'createdAt',
              header: 'Timestamp',
              render: (l) => (
                <span className="font-mono text-xs tabular-nums">
                  {new Date(l.createdAt).toLocaleString()}
                </span>
              ),
            },
            {
              key: 'action',
              header: 'Action',
              render: (l) => <Badge variant="primary">{l.action}</Badge>,
            },
            {
              key: 'actor',
              header: 'Actor',
              render: (l) => l.actor?.email || l.actorRole,
            },
            {
              key: 'patient',
              header: 'Patient',
              render: (l) => l.patient?.email || '—',
            },
            {
              key: 'resourceType',
              header: 'Resource',
              render: (l) => (
                <span className="font-mono text-xs">
                  {l.resourceType} {l.resourceId ? `(${l.resourceId.slice(-6)})` : ''}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
