import { useEffect, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import ExportCsvButton from '../../components/ui/ExportCsvButton.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { ErrorBox, Notice } from '../../components/ui/States.jsx';
import OrderDetailsModal from '../../components/orders/OrderDetailsModal.jsx'; // capital O: the file is OrderDetailsModal.jsx (Linux servers care)
import DeliveryProofModal from '../../components/orders/DeliveryProofModal.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { listOrders, updateOrderStatus } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';
import { ORDER_STATUS, TERMS, fmtDate, paymentBadge, peso } from '../../utils/format.js';

const LIMIT = 12;
const TABS = [{ value: '', label: 'All' }, ...Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))];
const NEXT = { pending_approval: ['batching', 'Approve'], batching: ['in_transit', 'Mark in transit'], in_transit: ['delivered', 'Mark delivered'] };

export default function ManageOrders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [viewingOrder, setViewingOrder] = useState(null); // State for order details modal
  const [deliveryOrder, setDeliveryOrder] = useState(null);

  useEffect(() => setPage(1), [status]);
  const { data, error, loading, reload } = useAsync(() => listOrders({ status, page, limit: LIMIT }), [status, page]);

  const move = async (o, to, proofFile = null) => {
    if (to === 'delivered' && !proofFile) { setActionError(''); setDeliveryOrder(o); return; }
    if (to === 'cancelled' && !window.confirm(`Cancel order ${o.orderNo}? This can't be undone.`)) return;
    setBusyId(o.id); setActionError('');
    try {
      await updateOrderStatus(o.id, to, proofFile);
      reload();
      if (to === 'delivered') setDeliveryOrder(null);
    } catch (e) { setActionError(errMsg(e)); } finally { setBusyId(null); }
  };

  const columns = [
    { header: 'Order', render: (o) => <div><button type="button" onClick={() => setViewingOrder(o)} className="font-medium text-[#1B3A8F] hover:underline focus-visible:rounded-sm">{o.orderNo}</button><p className="text-xs text-mut">{fmtDate(o.createdAt)}</p></div> },
    { header: 'Pharmacy', render: (o) => o.pharmacyName },
    { header: 'Items', align: 'right', render: (o) => o.itemCount },
    { header: 'Total', align: 'right', render: (o) => <b className="font-medium">{peso(o.total)}</b> },
    { header: 'Payment method', render: (o) => <span className="text-[13px]">{TERMS[o.paymentMethod] || o.paymentMethod}</span> },
    { header: 'Payment status', render: (o) => { const p = paymentBadge(o); return <Badge tone={p.tone}>{p.label}</Badge>; } },
    { header: 'Status', render: (o) => <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge> },
    { header: 'Actions', render: (o) => {
      const next = NEXT[o.status];
      return (
        <div className="flex gap-1.5 items-center">
          {next && <Button size="sm" variant="primary" disabled={busyId === o.id} onClick={() => move(o, next[0])}>{next[1]}</Button>}
          {o.status === 'pending_approval' && <Button size="sm" variant="danger" disabled={busyId === o.id} onClick={() => move(o, 'cancelled')}>Cancel</Button>}
        </div>); } },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">Orders</h1><p className="mt-1.5 text-[13px] text-mut">Approving an order reserves stock from the earliest-expiring batches and raises the invoice.</p></div>
        <ExportCsvButton type="orders" params={{ status }} pill onError={(e) => setActionError(errMsg(e))} />
      </div>
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-5 py-3.5" role="tablist" aria-label="Order status">
          {TABS.map((t) => (
            <button key={t.value} role="tab" aria-selected={status === t.value} onClick={() => setStatus(t.value)}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] transition-colors ${status === t.value ? 'border-navy bg-navy text-white' : 'border-line text-mut hover:bg-row'}`}>{t.label}</button>
          ))}
        </div>
        {(error || actionError) && <div className="px-4 pb-4">{error ? <ErrorBox message={error} onRetry={reload} /> : <Notice tone="red">{actionError}</Notice>}</div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}><DataTable columns={columns} rows={data?.data || []} minWidth={1040} empty="No orders in this status." /></div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="orders" />}
      </Card>
      
      {/* Order Details & Export Modal */}
      {viewingOrder && (
        <OrderDetailsModal orderId={viewingOrder.id} onClose={() => setViewingOrder(null)} />
      )}
      {deliveryOrder && <DeliveryProofModal order={deliveryOrder} busy={busyId === deliveryOrder.id} error={actionError} onClose={() => { if (busyId !== deliveryOrder.id) { setDeliveryOrder(null); setActionError(''); } }} onSubmit={(file) => move(deliveryOrder, 'delivered', file)} />}
    </div>
  );
}
