import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import ExportCsvButton from '../../components/ui/ExportCsvButton.jsx';
import { Input } from '../../components/ui/Field.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { ErrorBox } from '../../components/ui/States.jsx';
import ReturnDetailModal from '../../components/returns/ReturnDetailModal.jsx';
import { useAsync, useDebounced } from '../../hooks/useAsync.js';
import { listQuarantine, listReturns } from '../../services/admin.service.js';
import { fmtDate, num, peso } from '../../utils/format.js';
import { RETURN_REASON, STAFF_RETURN_STATUS } from '../../utils/returns.js';

const LIMIT = 12;
const TABS = [['requested', 'Needs review'], ['approved', 'Awaiting goods'], ['received', 'In quarantine'], ['completed', 'Completed'], ['rejected', 'Rejected'], ['', 'All']];

export default function Returns() {
  const [status, setStatus] = useState('requested');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const dq = useDebounced(q);
  useEffect(() => setPage(1), [status, dq]);
  const { data, error, loading, reload } = useAsync(() => listReturns({ status, q: dq, page, limit: LIMIT }), [status, dq, page]);
  const quarantine = useAsync(listQuarantine, []);
  const counts = data?.meta.counts || {};

  const columns = [
    { header: 'Return', render: (r) => <div><b className="font-medium">{r.returnNo}</b><p className="text-xs text-mut">{fmtDate(r.createdAt)}</p></div> },
    { header: 'Order', render: (r) => r.orderNo },
    { header: 'Pharmacy', render: (r) => r.pharmacyName },
    { header: 'Reason', render: (r) => <div>{RETURN_REASON[r.reasonType]}{r.outsideWindow && <p className="mt-0.5"><Badge tone="black">Outside {r.windowDays} days</Badge></p>}</div> },
    { header: 'Units', align: 'right', render: (r) => num(r.unitCount) },
    { header: 'Value', align: 'right', render: (r) => peso(r.status === 'requested' ? r.requestedValue : r.refundAmount, 2) },
    { header: 'Status', render: (r) => { const s = STAFF_RETURN_STATUS[r.status]; return <div><Badge tone={s.tone}>{s.label}</Badge>{r.status === 'received' && <p className="mt-0.5 text-xs text-mut">{r.quarantineUnits} unit(s) waiting</p>}</div>; } },
    { header: '', render: (r) => <Button size="sm" variant={r.status === 'requested' ? 'primary' : 'secondary'} onClick={() => setOpen(r.id)}>{r.status === 'requested' ? 'Review' : 'Open'}</Button> },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">Returns</h1><p className="mt-1.5 text-[13px] text-mut">Review requests, refund the invoice, and decide what happens to the goods that come back.</p></div>
        <ExportCsvButton type="returns" params={{ status, q: dq }} pill />
      </div>
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-row text-navy"><RotateCcw size={20} strokeWidth={1.75} /></span>
        <div><p className="font-cond text-[22px] font-semibold leading-none">{num(quarantine.data?.totalUnits)} units in quarantine</p><p className="mt-1 text-xs text-mut">Returned goods are held here. They are not sellable stock until someone puts them back on sale.</p></div>
        {quarantine.data?.totalUnits > 0 && <Button size="sm" className="ml-auto" onClick={() => setStatus('received')}>Show them</Button>}
      </Card>
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Return status">
            {TABS.map(([value, label]) => (
              <button key={value} role="tab" aria-selected={status === value} onClick={() => setStatus(value)}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] transition-colors ${status === value ? 'border-navy bg-navy text-white' : 'border-line text-mut hover:bg-row'}`}>
                {label}{value && counts[value] ? ` · ${counts[value]}` : ''}
              </button>
            ))}
          </div>
          <Input className="w-full sm:w-64 lg:w-72" placeholder="Search return, order or pharmacy" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search returns" />
        </div>
        {error && <div className="px-4 pb-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}><DataTable columns={columns} rows={data?.data || []} minWidth={980} empty="No returns here." /></div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="returns" />}
      </Card>
      {open && <ReturnDetailModal returnId={open} onClose={() => setOpen(null)} onChanged={() => { reload(); quarantine.reload(); }} />}
    </div>
  );
}
