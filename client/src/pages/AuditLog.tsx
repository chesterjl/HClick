// client/src/pages/AuditLog.tsx
// Owner only (route guard in App.tsx + backend)
import { useState } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Select from '../components/ui/Select';
import Table from '../components/ui/Table';
import { auditService } from '../service/auditService';
import type { AuditAction, AuditEntity, AuditLog as Log } from '../service/types';
import { formatDateTime } from '../utils/format';
import { useDebounce } from '../utils/useDebounce';
import { useFetch } from '../utils/useFetch';

const LIMIT = 15;
const ENTITIES: Record<AuditEntity, string> = {
  product: 'Products', category: 'Categories', brand: 'Brands', supplier: 'Suppliers',
  user: 'Users', preorder: 'Preorders', purchase: 'Purchases', sale: 'Sales',
};
const TONE: Record<AuditAction, 'success' | 'info' | 'danger' | 'warning'> = {
  create: 'success', update: 'info', delete: 'danger', adjust: 'warning', status: 'warning', reset_password: 'warning', return: 'warning',
};
const LABEL: Record<AuditAction, string> = {
  create: 'Created', update: 'Updated', delete: 'Deleted', adjust: 'Stock adjusted', status: 'Status', reset_password: 'Password reset', return: 'Return',
};

export default function AuditLog() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [entity, setEntity] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const filtered = Boolean(search || entity || from || to);

  const { data, loading, error } = useFetch(
    () => auditService.list({
      page, limit: LIMIT, search: debouncedSearch.trim() || undefined,
      entity: entity || undefined, from: from || undefined, to: to || undefined,
    }),
    [page, debouncedSearch, entity, from, to]
  );

  return (
    <>
      <PageHeader title="Audit log" description="Who changed what. Entries are kept for 1 year." />
      <Card>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="relative min-w-52 flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input type="search" placeholder="Search user or details" aria-label="Search audit log" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-info focus:outline-none" />
          </div>
          <Select aria-label="Filter by area" className="w-full sm:w-44" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }}>
            <option value="">All areas</option>
            {(Object.keys(ENTITIES) as AuditEntity[]).map((k) => <option key={k} value={k}>{ENTITIES[k]}</option>)}
          </Select>
          <Input label="From" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          <Input label="To" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          {filtered && <Button variant="ghost" onClick={() => { setSearch(''); setEntity(''); setFrom(''); setTo(''); setPage(1); }}>Clear</Button>}
        </div>

        <Table<Log>
          loading={loading && !data} error={error} data={data?.data ?? []} rowKey={(l) => l._id}
          emptyMessage={filtered ? 'No entries match your filters.' : 'No activity recorded yet.'}
          columns={[
            { header: 'Date', cell: (l) => formatDateTime(l.createdAt) },
            { header: 'User', cell: (l) => <span className="font-medium">{l.actorName}</span> },
            { header: 'Action', cell: (l) => <Badge tone={TONE[l.action]}>{LABEL[l.action]}</Badge> },
            { header: 'Area', cell: (l) => ENTITIES[l.entity] },
            { header: 'Details', cell: (l) => l.summary },
          ]}
        />
        {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />}
      </Card>
    </>
  );
}