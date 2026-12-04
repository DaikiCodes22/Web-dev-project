import { MoreHorizontal } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import { peso } from '../../utils/format.js';

const axis = (v) =>
  v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v;

function ProfitTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg bg-ink px-3 py-2 text-xs text-white shadow-lg">
      <p className="text-white/70">{p.label}</p>
      <p className="mt-0.5 font-semibold">{peso(p.value)}</p>
    </div>
  );
}

export default function ProfitTrendCard({ total = 0, changePct = 0, points = [] }) {
  return (
    <Card className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[13px] font-medium text-mut">Total Profit</h2>
          <div className="mt-1 font-cond text-[30px] font-bold leading-none tracking-tight text-ink tabular-nums">
            <CountUp value={total} format={peso} />
          </div>
          <p className="mt-1.5 text-xs text-mut">
            <span className={`font-semibold tabular-nums ${changePct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {changePct >= 0 ? '+' : ''}<CountUp value={changePct} duration={750} />%
            </span>{' '}from last month
          </p>
        </div>
        <button type="button" aria-label="Profit trend options" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="h-[340px] w-full" aria-label="Total profit trend chart">
        {points.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-line bg-slate-50/50 text-xs text-mut">No profit trend data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 12, right: 6, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="navyProfitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1B3A8F" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#1B3A8F" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E1E7F0" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#5B6780' }} dy={6} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#5B6780' }} tickFormatter={axis} />
              <Tooltip content={<ProfitTip />} />
              <Area
                type="linear"
                dataKey="value"
                stroke="#1B3A8F"
                strokeWidth={2}
                fill="url(#navyProfitFill)"
                dot={{ r: 3, fill: '#FFFFFF', stroke: '#1B3A8F', strokeWidth: 2 }}
                activeDot={{ r: 5, fill: '#1B3A8F', stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive
                animationBegin={100}
                animationDuration={950}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
