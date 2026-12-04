import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Card, { CardHeader } from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import { num } from '../../utils/format.js';

export default function LowStockCard({ lowStock }) {
  const [barReady, setBarReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setBarReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        title="Low stock"
        subtitle={
          <>
            <CountUp value={lowStock.count} format={num} duration={700} /> Products are below their reorder point
          </>
        }
        action={
          <Link
            to="/admin/inventory"
            className="text-[13px] font-medium text-[#1B3A8F] hover:underline"
          >
            View all products →
          </Link>
        }
      />
      <div>
        <div className="flex justify-between py-1.5 text-[11px] uppercase tracking-[0.08em] text-mut"><span>Product</span><span>On hand / reorder at</span></div>
        {lowStock.items.length === 0 && <p className="py-4 text-mut">All products are above their reorder point.</p>}
        {lowStock.items.map((p) => {
          const ratio = p.reorderPoint ? p.onHand / p.reorderPoint : 1;
          const critical = ratio < 0.35;
          const targetWidth = Math.max(4, Math.min(100, ratio * 100));
          return (
            <div key={p.id} className="flex items-center gap-4 border-b border-dashed border-line py-3 last:border-0">
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-mut">{p.packSize}</p></div>
              <div className="h-1.5 w-[88px] shrink-0 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{ width: barReady ? `${targetWidth}%` : '0%', background: critical ? '#B42323' : '#1B3A8F' }}
                />
              </div>
              <span className={`w-24 shrink-0 text-right text-[13px] font-medium tabular-nums ${critical ? 'text-bad' : ''}`}>
                <CountUp value={p.onHand} format={num} /> / {num(p.reorderPoint)}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
