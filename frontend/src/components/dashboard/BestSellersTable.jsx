import { ArrowDown, ArrowUp, Pill } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import DataTable from '../ui/DataTable.jsx';
import { STOCK_STATUS, num, peso } from '../../utils/format.js';

const columns = [
  { header: 'SKU', render: (p) => <span className="text-mut">{p.sku}</span> },
  { header: 'Product', render: (p) => (
    <div className="flex items-center gap-3.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-line"><Pill size={18} strokeWidth={1.75} /></span>
      <div><p className="font-medium">{p.name}</p><p className="text-xs text-mut">{p.packSize}</p></div>
    </div>) },
  { header: 'Units sold', align: 'right', render: (p) => <span className="tabular-nums"><CountUp value={p.unitsSold} format={num} /> units</span> },
  { header: 'Revenue', align: 'right', render: (p) => {
    const up = p.trend !== 'down';
    return (
      <span className={`inline-flex items-center gap-2 font-medium tabular-nums ${up ? 'text-ok' : 'text-bad'}`}>
        <span className={`grid h-4 w-4 place-items-center rounded-full border-[1.5px] ${up ? 'border-ok' : 'border-bad'}`}>{up ? <ArrowUp size={10} /> : <ArrowDown size={10} />}</span>
        <CountUp value={p.revenue} format={peso} />
      </span>); } },
  { header: 'Stock', render: (p) => { const s = STOCK_STATUS[p.stockStatus] || STOCK_STATUS.healthy; return <Badge tone={s.tone}>{s.label}</Badge>; } },
];

export default function BestSellersTable({ products }) {
  return (
    <Card className="rounded-2xl">
      <div className="flex items-center justify-between px-6 py-5"><h2 className="text-[17px] font-semibold">Best selling products</h2><span className="text-xs text-mut">Last 30 days</span></div>
      <DataTable columns={columns} rows={products} empty="No sales in the last 30 days." />
    </Card>
  );
}
