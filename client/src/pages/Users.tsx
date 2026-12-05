// client/src/pages/Users.tsx

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyIcon, MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react';
import CreateAccountModal from '../components/users/CreateAccountModal';
import ResetPasswordModal from '../components/users/ResetPasswordModal';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Select from '../components/ui/Select';
import Table, { type Column } from '../components/ui/Table';
import Textarea from '../components/ui/Textarea';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../service/api';
import { userService } from '../service/userService';
import type { User } from '../service/types';
import { formatDate } from '../utils/format';
import { useDebounce } from '../utils/useDebounce';

const LIMIT = 10;

// Owner-only (route guard in App.tsx + backend). Accounts are deactivated, never deleted.
export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [roleChange, setRoleChange] = useState<{ u: User; role: 'staff' | 'manager' } | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['users', { page, search: debouncedSearch.trim(), status }],
    queryFn: () => userService.list({ page, limit: LIMIT, search: debouncedSearch.trim() || undefined, status: status || undefined }),
    placeholderData: keepPreviousData,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const [deactivating, setDeactivating] = useState<User | null>(null);
  const [reactivating, setReactivating] = useState<User | null>(null);
  const [reason, setReason] = useState('');

  const statusMutation = useMutation({
    mutationFn: ({ u, isActive }: { u: User; isActive: boolean }) =>
      userService.setStatus(u._id, { isActive, reason: isActive ? undefined : reason.trim() || undefined }),
    onSuccess: (res) => {
      toast.success(res.message);
      setDeactivating(null);
      setReactivating(null);
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const roleMutation = useMutation({
    mutationFn: ({ u, role }: { u: User; role: 'staff' | 'manager' }) => userService.setRole(u._id, role),
    onSuccess: (res) => { toast.success(res.message); void queryClient.invalidateQueries({ queryKey: ['users'] }); },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setRoleChange(null),
  });

  const columns: Column<User>[] = [
    {
      header: 'Name',
      cell: (u) => (
        <p className="font-medium">{u.name}{u._id === me?._id && <span className="ml-2 text-xs text-ink-muted">(you)</span>}</p>
      ),
    },
    { header: 'Email', cell: (u) => u.email },
    { header: 'Role', cell: (u) => <span className="capitalize">{u.role}</span> },
    {
      header: 'Status',
      cell: (u) => (
        <span className="flex flex-wrap gap-1" title={u.suspensionReason}>
          <Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
          {u.mustChangePassword && <Badge tone="warning">Temp password</Badge>}
        </span>
      ),
    },
    { header: 'Created', cell: (u) => formatDate(u.createdAt) },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (u) => {
        // The backend blocks these too; the UI just hides the buttons
        if (u._id === me?._id || u.role === 'owner') return <span className="text-ink-muted">-</span>;
        return (
          <div className="flex flex-wrap justify-end gap-1">
            <Button variant="ghost" className="size-9 px-0" aria-label={`Reset password for ${u.name}`} title="Reset password" onClick={() => setResetting(u)}>
              <KeyIcon className="h-4 w-4 shrink-0" />
            </Button>
            <Button variant="secondary" className="h-9" onClick={() => setRoleChange({ u, role: u.role === 'manager' ? 'staff' : 'manager' })}>
              {u.role === 'manager' ? 'Make staff' : 'Make manager'}
            </Button>
            {u.isActive ? (
              <Button variant="secondary" className="h-9 hover:text-danger" onClick={() => { setReason(''); setDeactivating(u); }}>Deactivate</Button>
            ) : (
              <Button variant="secondary" className="h-9" onClick={() => setReactivating(u)}>Reactivate</Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Users"
        description="Create staff accounts and control who can access HClick. Inactive users cannot log in."
        action={<Button onClick={() => setCreateOpen(true)}><PlusIcon className="h-4 w-4 shrink-0" /> Create account</Button>}
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search" placeholder="Search name or email" aria-label="Search users" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-info focus:outline-none"
            />
          </div>
          <Select aria-label="Filter by status" className="w-full sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>

        <Table<User>
          loading={isLoading} error={error ? getErrorMessage(error) : ''} data={data?.data ?? []} rowKey={(u) => u._id} columns={columns}
          emptyMessage={search || status ? 'No users match your filters.' : 'No users yet.'}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>

      <CreateAccountModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />

      <Modal open={Boolean(deactivating)} onClose={() => setDeactivating(null)} title="Deactivate account">
        <p className="text-sm text-ink-muted">
          <span className="font-medium text-ink">{deactivating?.name}</span> will be signed out and won't be able to log in until you reactivate the account. Their records are kept.
        </p>
        <div className="mt-4">
          <Textarea label="Reason (optional)" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeactivating(null)}>Cancel</Button>
          <Button variant="danger" loading={statusMutation.isPending} onClick={() => deactivating && statusMutation.mutate({ u: deactivating, isActive: false })}>Deactivate</Button>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(reactivating)} title="Reactivate account" confirmLabel="Reactivate" loading={statusMutation.isPending}
        message={<><span className="font-medium text-ink">{reactivating?.name}</span> will be able to log in again.</>}
        onConfirm={() => reactivating && statusMutation.mutate({ u: reactivating, isActive: true })} onCancel={() => setReactivating(null)}
      />
      <ConfirmModal
        open={Boolean(roleChange)} title="Change role" confirmLabel="Change role" loading={roleMutation.isPending}
        message={roleChange && (roleChange.role === 'manager'
          ? <><span className="font-medium text-ink">{roleChange.u.name}</span> will be able to manage products, suppliers, stock and purchases, and see cost prices. They will be signed out and must log in again.</>
          : <><span className="font-medium text-ink">{roleChange.u.name}</span> will lose management access and become regular staff. They will be signed out and must log in again.</>)}
        onConfirm={() => roleChange && roleMutation.mutate(roleChange)} onCancel={() => setRoleChange(null)}
      />
    </>
  );
}