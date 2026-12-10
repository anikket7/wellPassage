import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { adminApi } from '@/api/admin.api';
import { useToast } from '@/context/ToastContext';
import { Card, Skeleton } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DataTable } from '@/components/ui/DataTable';

export default function AdminUsers() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ q: '', role: '', isActive: '' });

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users', filters],
    queryFn: () => adminApi.getUsers(filters),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }) => adminApi.updateUserStatus(id, isActive),
    onSuccess: () => {
      toast.success('User status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error('Failed', err.response?.data?.message || err.message),
  });

  return (
    <div className="space-y-6">
      <Helmet>
        <title>User Management | {APP_NAME}</title>
      </Helmet>

      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink">User Management</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Search platform accounts by name or email, filter by role, or change active status.
        </p>
      </div>

      <Card className="p-4">
        <div className="grid max-w-3xl gap-3 sm:grid-cols-3">
          <Input
            label="Search name or email"
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          />
          <Select
            label="Role"
            value={filters.role}
            onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}
            options={[
              { value: '', label: 'All roles' },
              { value: 'patient', label: 'Patient' },
              { value: 'doctor', label: 'Doctor' },
              { value: 'admin', label: 'Admin' },
            ]}
          />
          <Select
            label="Account Status"
            value={filters.isActive}
            onChange={(e) => setFilters((f) => ({ ...f, isActive: e.target.value }))}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' },
            ]}
          />
        </div>
      </Card>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <DataTable
          caption="Registered platform users"
          data={users}
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'email', header: 'Email' },
            {
              key: 'role',
              header: 'Role',
              render: (u) => <Badge variant="info">{u.role}</Badge>,
            },
            {
              key: 'isActive',
              header: 'Status',
              render: (u) => (
                <Badge variant={u.isActive ? 'success' : 'danger'}>
                  {u.isActive ? 'Active' : 'Inactive'}
                </Badge>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (u) =>
                u.role !== 'admin' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => statusMutation.mutate({ id: u._id, isActive: !u.isActive })}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                ) : (
                  <span className="text-xs text-ink-muted">Admin</span>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}
