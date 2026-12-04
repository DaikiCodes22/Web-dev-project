import { Link } from 'react-router-dom';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import DataTable from '../ui/DataTable.jsx';
import { ORDER_STATUS, fmtDate, initials, num, peso } from '../../utils/format.js';

const columns = [
  {
    header: 'Order ID',
    render: (o) => (
      <div>
        <b className="font-mono text-[13px] font-semibold text-slate-900">{o.orderNo}</b>
        {o.createdAt && (
          <p className="text-[11px] text-mut">{fmtDate(o.createdAt)}</p>
        )}
      </div>
    ),
  },
  {
    header: 'Pharmacy',
    render: (o) => (
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-row text-[11px] font-semibold text-slate-600">
          {initials(o.pharmacyName)}
        </span>
        <span className="font-medium text-slate-800">{o.pharmacyName}</span>
      </div>
    ),
  },
  {
    header: 'Items',
    align: 'right',
    render: (o) => <span className="tabular-nums text-slate-600"><CountUp value={o.itemCount} format={num} /></span>,
  },
  {
    header: 'Total',
    align: 'right',
    render: (o) => (
      <b className="font-cond text-[15px] font-semibold tabular-nums text-slate-900">
        <CountUp value={o.total} format={peso} />
      </b>
    ),
  },
  {
    header: 'Payment',
    render: (o) => (
      <Badge tone={o.payment?.tone || 'gray'}>
        {o.payment?.label || 'Pending'}
      </Badge>
    ),
  },
  {
    header: 'Order status',
    render: (o) => {
      const s = ORDER_STATUS[o.status] || { tone: 'gray', label: o.status };
      return <Badge tone={s.tone}>{s.label}</Badge>;
    },
  },
  {
    header: '',
    align: 'right',
    render: (o) => (
      <Link
        to={`/admin/orders?orderId=${o.id}`}
        className="inline-flex rounded-lg border border-line px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-row"
      >
        View
      </Link>
    ),
  },
];

export default function RecentOrdersTable({ orders = [] }) {
  return (
    <Card className="rounded-2xl">
      <div className="flex items-center justify-between gap-2.5 px-6 py-5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[17px] font-semibold text-slate-900">Recent orders</h2>
          {orders.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              Latest {orders.length}
            </span>
          )}
        </div>

        <Link
          to="/admin/orders"
          className="text-[13px] font-medium text-[#1B3A8F] hover:underline"
        >
          View all orders →
        </Link>
      </div>

      <DataTable
        columns={columns}
        rows={orders}
        empty="No recent orders found."
      />
    </Card>
  );
}