import { useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { ErrorBox } from '../../components/ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { myReturns } from '../../services/store.service.js';
import { fmtDate, num, peso } from '../../utils/format.js';
import { PHARMACY_RETURN_STATUS, RETURN_REASON } from '../../utils/returns.js';

const LIMIT = 10;
const columns = [
  { header: 'Return', render: (r) => <div><b className="font-medium">{r.returnNo}</b><p className="text-xs text-mut">{fmtDate(r.createdAt)}</p></div> },
  { header: 'Order', render: (r) => r.orderNo },
  { header: 'Reason', render: (r) => RETURN_REASON[r.reasonType] },
  { header: 'Units', align: 'right', render: (r) => num(r.unitCount) },
  { header: 'Status', render: (r) => { const s = PHARMACY_RETURN_STATUS[r.status]; return <Badge tone={s.tone}>{s.label}</Badge>; } },
  { header: 'Refund', align: 'right', render: (r) => (['approved', 'received', 'completed'].includes(r.status) ? <b className="font-medium">{peso(r.refundAmount, 2)}</b> : <span className="text-mut">—</span>) },
  { header: 'Our reply', render: (r) => <span className="text-[13px] text-mut">{r.decisionNote || (r.status === 'requested' ? 'We are reviewing your request.' : '')}</span> },
];

export default function MyReturns() {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useAsync(() => myReturns({ page, limit: LIMIT }), [page]);
  return (
    <div className="grid gap-4">
      <div><h1 className="font-cond text-[30px] font-semibold leading-none">My returns</h1><p className="mt-1.5 text-[13px] text-mut">Start a return from <b>My orders</b> once an order has been delivered.</p></div>
      <Card className="rounded-2xl">
        {error && <div className="p-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <DataTable columns={columns} rows={data?.data || []} minWidth={860} empty="You haven't requested any returns." />
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="returns" />}
      </Card>
    </div>
  );
}
