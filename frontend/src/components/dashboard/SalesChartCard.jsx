import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import ExportCsvButton from '../ui/ExportCsvButton.jsx';
import Segmented from '../ui/Segmented.jsx';
import { ErrorBox } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getSales } from '../../services/admin.service.js';
import { peso, pesoCompact } from '../../utils/format.js';

const PERIODS = [
  { value: 'weekly', label: '7d' },
  { value: 'monthly', label: '30d' },
  { value: 'yearly', label: '12m' },
];

const axis = (v) =>
  v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v;

function Tip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg bg-ink px-3 py-2 text-xs text-white shadow-lg">
      <p className="text-white/70">{p.label}</p>
      <p className="mt-0.5 font-semibold">{peso(p.value)}</p>
    </div>
  );
}

export default function SalesChartCard() {
  const [period, setPeriod] = useState('monthly');
  const { data, error, reload } = useAsync(() => getSales(period), [period]);

  const points = data?.points || [];
  const last = points.length - 1;
  const change = data?.headline?.changePct;
  const dataSignature = points.map((p) => p.label).join('|');

  return (
    <Card className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-white p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[13px] font-medium text-mut">Total sales</h2>
          <div className="mt-1 font-cond text-[30px] font-bold leading-none tracking-tight text-ink tabular-nums">
            {data ? <CountUp value={data.headline.total} format={pesoCompact} /> : '—'}
          </div>
          {change != null && (
            <p className="mt-1.5 text-xs text-mut">
              <span
                className={`font-semibold tabular-nums ${
                  change >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {change >= 0 ? '+' : ''}
                <CountUp value={change} duration={750} />%
              </span>{' '}
              from last period
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Sales period"
            value={period}
            onChange={setPeriod}
            options={PERIODS}
          />
          <ExportCsvButton type="sales" params={{ period }} label="Export" />
        </div>
      </div>

      {/* Expanded Bar Chart */}
      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <div className="h-[340px] w-full" aria-label="Total sales bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              key={dataSignature}
              data={points}
              margin={{ top: 10, right: 4, left: -16, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E1E7F0" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#5B6780' }}
                dy={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#5B6780' }}
                tickFormatter={axis}
              />
              <Tooltip cursor={{ fill: '#F8FAFC' }} content={<Tip />} />
              <Bar
                dataKey="value"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive
                animationBegin={60}
                animationDuration={850}
                animationEasing="ease-out"
              >
                {points.map((p, i) => (
                  <Cell
                    key={p.key || i}
                    fill="#1B3A8F"
                    fillOpacity={i === last ? 1 : 0.78}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}