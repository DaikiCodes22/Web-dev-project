import { useEffect, useState } from 'react';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import DataTable from '../../../components/ui/DataTable.jsx';
import ExportCsvButton from '../../../components/ui/ExportCsvButton.jsx';
import { Input, Select } from '../../../components/ui/Field.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Segmented from '../../../components/ui/Segmented.jsx';
import { ErrorBox } from '../../../components/ui/States.jsx';
import { useAsync, useDebounced } from '../../../hooks/useAsync.js';
import { listFinancePayments } from '../../../services/admin.service.js';
import { peso } from '../../../utils/format.js';
import { PAYMENT_METHOD_LABEL, dt } from '../../../utils/returns.js';

const LIMIT = 15;
const DIRECTIONS = [{ value: '', label: 'All' }, { value: 'in', label: 'Incoming' }, { value: 'out', label: 'Outgoing' }];

const Stat = ({ label, value, hint, tone = '' }) => (
  <Card className="p-5"><p className="text-[13px] text-mut">{label}</p><p className={`mt-1 font-cond text-[28px] font-semibold leading-none ${tone}`}>{value}</p><p className="mt-1.5 text-xs text-mut">{hint}</p></Card>
);

export default function Payments() {
  const [direction, setDirection] = useState('');
  const [method, setMethod] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  useEffect(() => setPage(1), [direction, method, dq, from, to]);
  const { data, error, loading, reload } = useAsync(() => listFinancePayments({ direction, method, q: dq, from, to, page, limit: LIMIT }), [direction, method, dq, from, to, page]);
  const totals = data?.meta.totals;

  const columns = [
    { header: 'Date', render: (p) => <span className="whitespace-nowrap text-mut">{dt(p.paidAt)}</span> },
    { header: 'Type', render: (p) => <Badge tone={p.direction === 'in' ? 'green' : 'red'}>{p.direction === 'in' ? 'Incoming' : 'Outgoing'}</Badge> },
    { header: 'Invoice', render: (p) => <div><span className="font-medium">{p.invoiceNo}</span><p className="text-xs text-mut">{p.orderNo}</p></div> },
    { header: 'Pharmacy', render: (p) => p.pharmacyName },
    { header: 'Method', render: (p) => <span title={p.implicit ? 'This invoice was marked paid without a separate payment record' : undefined}>{PAYMENT_METHOD_LABEL[p.method] || p.method}</span> },
    { header: 'Reference', render: (p) => <span className="text-xs text-mut">{p.returnNo ? `Return ${p.returnNo}` : p.reference || '—'}</span> },
    { header: 'Amount', align: 'right', render: (p) => <b className={`font-medium ${p.amount < 0 ? 'text-bad' : 'text-ok'}`}>{p.amount < 0 ? '−' : '+'}{peso(Math.abs(p.amount), 2)}</b> },
    { header: 'Recorded by', render: (p) => <span className="text-mut">{p.recordedBy || (p.implicit ? 'Automatic' : '—')}</span> },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">Payments</h1><p className="mt-1.5 text-[13px] text-mut">Every payment received and every refund paid out. Refunds are shown as negative amounts.</p></div>
        <ExportCsvButton type="payments" params={{ direction, method, q: dq, from, to }} pill />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Money in" value={peso(totals?.moneyIn, 2)} hint="Payments received" tone="text-ok" />
        <Stat label="Refunds out" value={peso(totals?.refundsOut, 2)} hint="Returned to pharmacies" tone={totals?.refundsOut > 0 ? 'text-bad' : ''} />
        <Stat label="Net received" value={peso(totals?.net, 2)} hint="Money in minus refunds out" />
      </div>
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented label="Direction" value={direction} onChange={setDirection} options={DIRECTIONS} />
            <Select className="w-full sm:w-44" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="All methods" options={Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => ({ value, label }))} aria-label="Method" />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Input className="w-full sm:w-64" placeholder="Search invoice, order, pharmacy or reference" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search payments" />
            <div className="flex items-center gap-2">
              <Input type="date" className="w-36" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
              <span className="text-xs text-mut">to</span>
              <Input type="date" className="w-36" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
            </div>
          </div>
        </div>
        {error && <div className="px-4 pb-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}><DataTable columns={columns} rows={data?.data || []} rowKey={(p) => p.id ?? `auto-${p.invoiceId}`} minWidth={980} empty="No payments match these filters." /></div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="payments" />}
      </Card>
    </div>
  );
}
