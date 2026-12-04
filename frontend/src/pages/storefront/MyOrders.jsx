import { useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { ErrorBox, Notice } from '../../components/ui/States.jsx';
import ReturnRequestModal from '../../components/returns/ReturnRequestModal.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { myOrders } from '../../services/store.service.js';
import { ORDER_STATUS, fmtDate, paymentBadge, peso } from '../../utils/format.js';

const LIMIT = 10;

export default function MyOrders() {
  const [page, setPage] = useState(1);
  const [returning, setReturning] = useState(null);
  const [sent, setSent] = useState(null);
  const { data, error, reload } = useAsync(() => myOrders({ page, limit: LIMIT }), [page]);

  const columns = [
    { header: 'Order', render: (o) => <div><Link to={`/store/orders/${o.id}`} className="font-medium text-[#1B3A8F] hover:underline focus-visible:rounded-sm">{o.orderNo}</Link><p className="text-xs text-mut">{fmtDate(o.createdAt)}</p></div> },
    { header: 'Items', align: 'right', render: (o) => o.itemCount },
    { header: 'Total', align: 'right', render: (o) => <b className="font-medium">{peso(o.total, 2)}</b> },
    { header: 'Payment', render: (o) => { const p = paymentBadge(o); return <Badge tone={p.tone}>{p.label}</Badge>; } },
    { header: 'Status', render: (o) => <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge> },
    { header: '', render: (o) => (o.status === 'delivered' ? <Button size="sm" onClick={() => { setSent(null); setReturning(o); }}>Return or refund</Button> : null) },
  ];

  return (
    <div className="grid gap-4">
      <h1 className="font-cond text-[30px] font-semibold leading-none">My orders</h1>
      {sent && <Notice tone="green">Return {sent.returnNo} was sent. We'll review it and update you in <Link to="/store/returns" className="font-medium underline">My returns</Link>.</Notice>}
      <Card className="rounded-2xl">
        {error && <div className="p-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <DataTable columns={columns} rows={data?.data || []} minWidth={760} empty="You haven't placed any orders yet." />
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="orders" />}
      </Card>
      {returning && <ReturnRequestModal order={returning} onClose={() => setReturning(null)} onSaved={(r) => { setReturning(null); setSent(r); }} />}
    </div>
  );
}
