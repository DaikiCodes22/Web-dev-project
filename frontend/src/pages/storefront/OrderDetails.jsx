import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Circle, CreditCard, MapPin, Package, Printer, ReceiptText, ShieldCheck } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import DeliveryProofPhoto from '../../components/orders/DeliveryProofPhoto.jsx';
import { ErrorBox, Spinner } from '../../components/ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getMyOrder } from '../../services/store.service.js';
import { fmtDate, ORDER_STATUS, peso, TERMS } from '../../utils/format.js';

const FLOW = [
  { key: 'ordered', label: 'Order placed', description: 'Your order has been received' },
  { key: 'confirmed', label: 'Confirmed', description: 'Your order has been approved' },
  { key: 'shipped', label: 'In transit', description: 'Your order is on its way' },
  { key: 'delivered', label: 'Delivered', description: 'Your order has been delivered' },
];
const STAGE = { pending_approval: 0, batching: 1, in_transit: 2, delivered: 3 };
const when = (value) => value ? new Date(String(value).replace(' ', 'T')).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : null;

function OrderProgress({ order }) {
  const stage = STAGE[order.status] ?? 0;
  const dates = [order.createdAt, order.approvedAt, order.shippedAt, order.deliveredAt];
  const canceled = order.status === 'cancelled';
  return (
    <Card className="rounded-2xl border-line p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="text-base font-semibold text-ink">Order progress</h2><p className="mt-1 text-xs text-mut">Updates as your order moves through fulfillment.</p></div>
        {canceled && <Badge tone="neutral">Order cancelled</Badge>}
      </div>
      <div className="relative mt-7 grid grid-cols-4 gap-1">
        <div className="absolute left-[12.5%] right-[12.5%] top-[13px] h-0.5 bg-[#E1E7F0]" />
        <div className="absolute left-[12.5%] top-[13px] h-0.5 bg-[#1B3A8F] transition-all" style={{ width: `${canceled ? 0 : stage / 3 * 75}%` }} />
        {FLOW.map((item, index) => {
          const done = !canceled && index <= stage;
          return <div key={item.key} className="relative flex flex-col items-center text-center">
            <span className={`z-10 grid h-[27px] w-[27px] place-items-center rounded-full border-2 ${done ? 'border-[#1B3A8F] bg-[#1B3A8F] text-white' : 'border-[#D5DDE9] bg-white text-[#9AA7B9]'}`}>
              {done ? <Check size={14} strokeWidth={2.5} /> : <Circle size={10} fill="currentColor" />}
            </span>
            <span className={`mt-2 text-[11px] font-semibold sm:text-xs ${done ? 'text-ink' : 'text-mut'}`}>{item.label}</span>
            <span className="mt-1 hidden text-[10px] text-mut sm:block">{when(dates[index]) || 'Pending'}</span>
          </div>;
        })}
      </div>
    </Card>
  );
}

export default function OrderDetails() {
  const { id } = useParams();
  const { data: order, error, loading, reload } = useAsync(() => getMyOrder(id), [id]);
  if (loading && !order) return <div className="mx-auto max-w-[1000px] px-4 py-12"><Spinner /></div>;
  if (error || !order) return <div className="mx-auto grid max-w-[1000px] gap-4 px-4 py-8"><Link to="/store/orders" className="inline-flex items-center gap-2 text-sm font-medium text-[#1B3A8F]"><ArrowLeft size={16} /> Back to my orders</Link><ErrorBox message={error || 'Order not found.'} onRetry={reload} /></div>;

  const status = ORDER_STATUS[order.status] || { label: order.status, tone: 'neutral' };
  const payment = TERMS[order.paymentMethod] || order.paymentMethod;
  const itemCount = order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const timeline = [
    { label: 'Order placed', detail: 'We received your order.', date: order.createdAt, done: true },
    { label: 'Order confirmed', detail: order.approvedAt ? 'Your order has been approved and is being prepared.' : 'This step will update after your order is approved.', date: order.approvedAt, done: Boolean(order.approvedAt) },
    { label: 'In transit', detail: order.shippedAt ? 'Your order has left for delivery.' : 'Delivery details will appear when your order ships.', date: order.shippedAt, done: Boolean(order.shippedAt) },
    { label: 'Delivered', detail: order.deliveredAt ? 'Your order has been delivered.' : 'This step will update once delivery is complete.', date: order.deliveredAt, done: Boolean(order.deliveredAt) },
  ];

  return (
    <div className="mx-auto grid max-w-[1000px] gap-4 px-4 py-7 sm:px-6 sm:py-10">
      <Link to="/store/orders" className="mb-1 inline-flex w-fit items-center gap-2 text-sm font-medium text-[#1B3A8F] transition-colors hover:text-[#2563EB]"><ArrowLeft size={16} /> Back to my orders</Link>

      <Card className="rounded-2xl border-line p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3"><h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Order {order.orderNo}</h1><Badge tone={status.tone}>{status.label}</Badge></div>
            <p className="mt-2 text-sm text-mut">Placed on {fmtDate(order.createdAt)}</p>
            {order.invoiceNo && <p className="mt-1 text-xs text-mut">Invoice {order.invoiceNo}</p>}
          </div>
          <Button variant="secondary" size="sm" onClick={() => window.print()} className="rounded-lg"><Printer size={15} /> Print</Button>
        </div>
      </Card>

      <OrderProgress order={order} />

      <Card className="rounded-2xl border-line p-5 sm:p-7">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><ReceiptText size={17} className="text-[#1B3A8F]" /> Order timeline</h2>
        <div className="mt-6">
          {timeline.map((event, index) => <div key={event.label} className="relative flex gap-4 pb-6 last:pb-0">
            {index < timeline.length - 1 && <span className={`absolute bottom-0 left-[13px] top-7 w-px ${event.done ? 'bg-[#1B3A8F]/40' : 'bg-line'}`} />}
            <span className={`z-10 grid h-[27px] w-[27px] shrink-0 place-items-center rounded-full ${event.done ? 'bg-[#1B3A8F] text-white' : 'border border-line bg-row text-mut'}`}>{event.done ? <Check size={14} /> : <Circle size={10} />}</span>
            <div className="min-w-0 pt-0.5"><div className="flex flex-wrap items-center gap-2"><h3 className={`text-sm font-semibold ${event.done ? 'text-ink' : 'text-mut'}`}>{event.label}</h3>{order.status === 'cancelled' && index === 0 && <Badge tone="neutral">Cancelled</Badge>}</div><p className="mt-1 text-xs leading-5 text-mut">{event.detail}</p>{event.date && <p className="mt-1 text-[11px] text-mut/80">{when(event.date)}</p>}{event.label === 'Delivered' && order.status === 'delivered' && <div className="mt-3"><p className="mb-2 text-xs font-medium text-ink">Proof of delivery</p><DeliveryProofPhoto orderId={order.id} hasProof={Boolean(order.deliveryPhoto)} compact /></div>}</div>
          </div>)}
        </div>
        {order.status === 'cancelled' && <p className="mt-5 rounded-xl border border-[#E1E7F0] bg-[#F8FAFF] p-3 text-xs text-mut">This order was cancelled and will not proceed to fulfillment.</p>}
      </Card>

      <Card className="overflow-hidden rounded-2xl border-line p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-ink">Order items</h2><span className="text-xs text-mut">{itemCount} {itemCount === 1 ? 'item' : 'items'}</span></div>
        <div className="mt-4 divide-y divide-line">
          {order.items.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#EFF5FF] text-[#1B3A8F]"><Package size={20} strokeWidth={1.6} /></span>
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{item.name}</p><p className="mt-1 text-xs text-mut">{item.sku}{item.packSize ? ` · ${item.packSize}` : ''} · Qty {item.quantity}</p></div>
            </div>
            <div className="shrink-0 text-right"><p className="text-sm font-semibold text-ink">{peso(item.lineTotal, 2)}</p><p className="mt-1 text-xs text-mut">{peso(item.unitPrice, 2)} each</p></div>
          </div>)}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-line pt-4"><span className="text-sm font-medium text-mut">Order total</span><span className="text-lg font-semibold text-[#0B1E4B]">{peso(order.total, 2)}</span></div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-2xl border-line p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><MapPin size={17} className="text-[#1B3A8F]" /> Fulfillment</h2>
          <p className="mt-3 text-sm font-medium text-ink">{order.pharmacyName}</p>
          <p className="mt-1 text-xs leading-5 text-mut">Order fulfillment is coordinated with your pharmacy account.</p>
        </Card>
        <Card className="rounded-2xl border-line p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><CreditCard size={17} className="text-[#1B3A8F]" /> Payment method</h2>
          <p className="mt-3 text-sm font-medium text-ink">{payment}</p>
          <p className="mt-1 text-xs leading-5 text-mut">Payment status: <span className="capitalize">{String(order.paymentStatus || 'unbilled').replaceAll('_', ' ')}</span></p>
          <p className="mt-1 text-xs leading-5 text-mut">Total: {peso(order.total, 2)}</p>
        </Card>
      </div>

      {order.notes && <Card className="rounded-2xl border-line p-5 sm:p-6"><h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><ShieldCheck size={16} className="text-[#1B3A8F]" /> Order note</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-mut">{order.notes}</p></Card>}
    </div>
  );
}
