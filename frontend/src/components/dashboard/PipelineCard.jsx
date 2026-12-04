import { useEffect, useState } from 'react';
import Card, { CardHeader } from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import { num } from '../../utils/format.js';

export default function PipelineCard({ pipeline }) {
  const [barReady, setBarReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setBarReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const stages = [
    { label: 'Pending approval', n: pipeline.pendingApproval, color: '#0F1B33' },
    { label: 'Batching', n: pipeline.batching, color: 'rgba(27,58,143,.4)' },
    { label: 'In transit', n: pipeline.inTransit, color: 'rgba(27,58,143,.7)' },
    { label: 'Delivered today', n: pipeline.deliveredToday, color: '#1B3A8F' },
  ];
  const max = Math.max(...stages.map((s) => s.n), 1);
  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        title="Order fulfillment pipeline"
        subtitle={
          <>
            <CountUp value={pipeline.pendingApproval} format={num} duration={700} /> of{' '}
            <CountUp value={pipeline.openOrders} format={num} duration={700} /> open orders are waiting for approval
          </>
        }
      />
      <div className="grid gap-3">
        {stages.map((s) => (
          <div key={s.label} className="grid gap-1.5">
            <div className="flex justify-between text-[13px]">
              <span>{s.label}</span>
              <span className="font-semibold tabular-nums">
                <CountUp value={s.n} format={num} />
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{ width: barReady ? `${(s.n / max) * 100}%` : '0%', background: s.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
