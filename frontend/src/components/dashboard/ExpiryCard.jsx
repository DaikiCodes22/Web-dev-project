import { useState } from 'react';
import { Cell, Pie, PieChart, Sector, Tooltip } from 'recharts';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import { num } from '../../utils/format.js';

// Custom active shape rendered cleanly on top with a shadow
const renderActiveShape = (props) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g style={{ filter: 'drop-shadow(0px 6px 12px rgba(15, 23, 42, 0.2))' }}>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 1}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
};

export default function ExpiryCard({ fefo = {} }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [selectedTier, setSelectedTier] = useState(null);
  const [animDone, setAnimDone] = useState(false);

  const tiers = fefo?.tiers ?? [];
  const unitsWithin30 = fefo?.unitsWithin30 ?? 0;

  const totalUnits = tiers.reduce((sum, t) => sum + (t.units || 0), 0);
  const hasData = totalUnits > 0;

  // Monochromatic blue-navy palette
  const tierConfig = {
    d30: { name: '≤ 30 days', color: '#111827', key: 'd30' },
    d60: { name: '31–60 days', color: '#4353D8', key: 'd60' },
    d90: { name: '61–90 days', color: '#CBD5E1', key: 'd90' }, // Slate gray so 0 units or light segments stand out
  };

  const chartSlices = tiers.map((t) => {
    const pct = totalUnits > 0 ? Math.round((t.units / totalUnits) * 100) : 0;
    return {
      ...(tierConfig[t.key] || { name: t.label, color: '#64748B', key: t.key }),
      value: t.units,
      pct,
    };
  });

  const chartData = hasData
    ? chartSlices
    : [{ key: 'empty', name: 'No Batches', value: 1, color: '#E2E8F0', pct: 0 }];

  const defaultActiveIdx = chartSlices.findIndex((s) => s.key === 'd30');
  const activeIndex =
    hoveredIndex !== null
      ? hoveredIndex
      : animDone
      ? defaultActiveIdx >= 0
        ? defaultActiveIdx
        : 0
      : undefined;

  return (
    <Card className="flex flex-col justify-between gap-6 p-6 rounded-2xl border border-line bg-white">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-800">
            Expiry Radar
          </h3>
          <p className="text-xs text-slate-400">
            {unitsWithin30 > 0 ? (
              <>
                <CountUp value={unitsWithin30} format={num} /> units require immediate clearance
              </>
            ) : (
              'All inventory within safe windows'
            )}
          </p>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 tabular-nums">
          {hasData ? (
            <>
              <CountUp value={totalUnits} format={num} /> At-Risk
            </>
          ) : (
            'Secure'
          )}
        </span>
      </div>

      {/* Main Content: Larger Donut + Clean Stacked Legend Side-by-Side */}
      <div className="flex items-center justify-around py-2">
        {/* Larger Donut Chart Container */}
        <div className="relative h-[212px] w-[212px] shrink-0">
          {/* Soft Center Recessed Well (behind chart & tooltip) */}
          <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center">
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white shadow-[inset_0_2px_6px_rgba(15,23,42,0.05)]">
              <span className="font-cond text-3xl font-bold tracking-tight text-slate-900 leading-none tabular-nums">
                <CountUp value={totalUnits} format={num} />
              </span>
              <span className="mt-1 text-xs font-medium text-slate-400">
                At-Risk
              </span>
            </div>
          </div>

          <div className="relative z-10">
            <PieChart width={212} height={212} className="overflow-visible">
              <Pie
                data={chartData}
                dataKey="value"
                cx="50%"
                cy="50%"
                innerRadius={68}
                outerRadius={96}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                isAnimationActive
                animationBegin={80}
                animationDuration={900}
                animationEasing="ease-out"
                onAnimationEnd={() => setAnimDone(true)}
                activeIndex={hasData ? activeIndex : undefined}
                activeShape={hasData && activeIndex !== undefined ? renderActiveShape : undefined}
                onMouseEnter={(_, idx) => hasData && setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {chartData.map((s, i) => (
                  <Cell key={i} fill={s.color} className="outline-none cursor-pointer" />
                ))}
              </Pie>
              {hasData && (
                <Tooltip
                  wrapperStyle={{ zIndex: 30, pointerEvents: 'none' }}
                  formatter={(value, name, item) => [
                    `${num(value)} units (${item.payload.pct}%)`,
                    item.payload.name,
                  ]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 16px -4px rgb(15 23 42 / 0.1)',
                    fontSize: '12px',
                    padding: '6px 10px',
                  }}
                />
              )}
            </PieChart>
          </div>
        </div>

        {/* Right Stacked Legend with Percentage Badges */}
        <ul className="flex flex-1 flex-col gap-3 pl-4 max-w-[240px]">
          {chartSlices.map((s, idx) => {
            const isSelected = selectedTier === s.key;
            return (
              <li
                key={s.key}
                onClick={() => setSelectedTier(isSelected ? null : s.key)}
                onMouseEnter={() => hasData && setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`cursor-pointer rounded-xl px-3 py-2 transition-colors ${
                  isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">{s.name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                    <CountUp value={s.pct} duration={750} />%
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-3 font-cond text-2xl font-bold tabular-nums text-slate-900">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: s.color }}
                  />
                  <CountUp value={s.value} format={num} />
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}