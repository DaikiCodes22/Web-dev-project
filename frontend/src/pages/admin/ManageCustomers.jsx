import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import ExportCsvButton from '../../components/ui/ExportCsvButton.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { ErrorBox } from '../../components/ui/States.jsx';
import CustomerFormModal from '../../components/customers/CustomerFormModal.jsx';
import CustomerDetailModal from '../../components/customers/CustomerDetailModal.jsx';
import { useAsync, useDebounced } from '../../hooks/useAsync.js';
import { listCustomers } from '../../services/admin.service.js';
import { CUSTOMER_STATUS, fmtDate, peso } from '../../utils/format.js';

const LIMIT = 10;

export default function ManageCustomers() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState(params.get('status') || '');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(params.get('new') ? { customer: null } : null);
  const [detail, setDetail] = useState(null);
  const dq = useDebounced(q);

  useEffect(() => { setPage(1); }, [dq, status]);
  useEffect(() => { if (params.get('new')) setParams({}, { replace: true }); }, [params, setParams]);

  const { data, error, loading, reload } = useAsync(() => listCustomers({ q: dq, status, page, limit: LIMIT }), [dq, status, page]);

  const columns = [
    { header: 'Business', render: (c) => <div><p className="font-medium">{c.name}</p><p className="text-xs capitalize text-mut">{c.storeType} · {c.city}</p></div> },
    { header: 'Owner / contact', render: (c) => <div>{c.contactName}<p className="text-xs text-mut">{c.contactEmail}</p><p className="text-xs text-mut">{c.contactPhone}</p></div> },
    { header: 'License', render: (c) => (
      <div>{c.licenseNumber}
        <p className={`flex items-center gap-1 text-xs ${c.licenseDaysLeft < 0 ? 'text-bad' : c.licenseDaysLeft <= 30 ? 'font-medium text-ink' : 'text-mut'}`}>
          {c.licenseDaysLeft <= 30 && <TriangleAlert size={12} aria-label="Expiring soon" />}{c.licenseDaysLeft < 0 ? 'Expired' : 'Expires'} {fmtDate(c.licenseExpiry)}
        </p></div>) },
    { header: 'Unpaid balance', align: 'right', render: (c) => <span className={c.currentBalance > 0 ? 'font-medium' : 'text-mut'}>{peso(c.currentBalance)}</span> },
    { header: 'Status', render: (c) => <Badge tone={CUSTOMER_STATUS[c.status].tone}>{CUSTOMER_STATUS[c.status].label}</Badge> },
    { header: 'Actions', render: (c) => (
      <div className="flex gap-1.5"><Button size="sm" onClick={() => setDetail(c)}>View profile</Button><Button size="sm" onClick={() => setForm({ customer: c })}>Edit</Button></div>) },
  ];

  const saved = () => { setForm(null); setDetail(null); reload(); };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-cond text-[30px] font-semibold leading-none">Pharmacy accounts</h1>
          <p className="mt-1.5 text-[13px] text-mut">{data ? `${data.meta.accounts ?? data.meta.total} accounts · ${data.meta.pending ?? 0} pending verification` : ' '}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton type="pharmacies" params={{ q: dq, status }} pill />
          <Button variant="primary" pill onClick={() => setForm({ customer: null })}>+ Add pharmacy</Button>
        </div>
      </div>
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <Input className="w-full sm:w-72" placeholder="Search name, TIN or license no." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pharmacies" />
          <Select className="w-full sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={Object.entries(CUSTOMER_STATUS).map(([value, s]) => ({ value, label: s.label }))} aria-label="Status" />
        </div>
        {error && <div className="px-4 pb-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}>
          <DataTable columns={columns} rows={data?.data || []} minWidth={980} empty="No pharmacies match these filters." />
        </div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="accounts" />}
      </Card>
      {form && <CustomerFormModal customer={form.customer} onClose={() => setForm(null)} onSaved={saved} />}
      {detail && <CustomerDetailModal customer={detail} onClose={() => setDetail(null)} onEdit={(c) => { setDetail(null); setForm({ customer: c }); }} onChanged={(c) => { setDetail(c); reload(); }} />}
    </div>
  );
}
