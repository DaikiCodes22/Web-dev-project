import { useState } from 'react';
import { Cell, Pie, PieChart, Sector, Tooltip } from 'recharts';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';
import { pesoCompact, peso } from '../../utils/format.js';

// Custom active slice renderer to replicate the stepped pop-out segment
const renderActiveShape = (props) => {
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
  } = props;

  return (
    <g style={{ filter: 'drop-shadow(0px 4px 8px rgba(15, 23, 42, 0.16))' }}>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 1}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
};

// Renders crisp percentage text centered inside each donut segment
const renderInnerLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
  payload,
}) => {
  if (!percent || percent < 0.12) return null; // Hide if slice is too narrow

  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.52;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  const isLightSlice = payload.key === 'current';

  return (
    <text
      x={x}
      y={y}
      fill={isLightSlice ? '#475569' : '#FFFFFF'}
      textAnchor="middle"
      dominantBaseline="central"
      className="pointer-events-none select-none text-[10px] font-semibold"
    >
      {`${(percent * 100).toFixed(1).replace(/\.0$/, '')}%`}
    </text>
  );
};

export default function ReceivablesCard({ aging = {} }) {
  const current = aging?.current ?? 0;
  const dueSoon = aging?.dueSoon ?? 0;
  const overdue = aging?.overdue ?? 0;
  const total = aging?.total ?? 0;

  const hasData = total > 0;

  // Monochromatic blue-navy palette (replaces harsh red with deep midnight navy)
  const slices = [
    { key: 'overdue', name: 'Overdue', value: overdue, color: '#111827' },       // Midnight Navy
    { key: 'dueSoon', name: 'Due in 7 days', value: dueSoon, color: '#4353D8' }, // Royal Indigo-Blue
    { key: 'current', name: 'Current', value: current, color: '#DCE3F0' },       // Soft Ice Blue-Gray
  ];

  // Default pop-out on 'Overdue' if > 0, otherwise 'Due in 7 days', or user hover
  const defaultActiveIdx = overdue > 0 ? 0 : dueSoon > 0 ? 1 : 2;
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [animDone, setAnimDone] = useState(false);
  const activeIndex = hoveredIndex !== null ? hoveredIndex : animDone ? defaultActiveIdx : undefined;

  const chartData = hasData
    ? slices
    : [{ key: 'empty', name: 'None', value: 1, color: '#E2E8F0' }];

  return (
    <Card className="flex flex-1 flex-col justify-between gap-4 p-6">
      {/* Header matching the clean top bar */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-800">
            Receivables Aging
          </h3>
          <p className="text-xs text-slate-400">
            {overdue > 0 ? `${peso(overdue)} past due` : 'All accounts current'}
          </p>
        </div>

        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
          {hasData ? 'Active' : 'No Balance'}
        </span>
      </div>

      {/* Main Content: Stepped Donut + Right Stacked Legend */}
      <div className="my-auto flex items-center justify-between gap-6 pt-1">
        {/* Donut Container */}
        <div className="relative h-44 w-44 shrink-0">
          {/* Soft Center Ring & Total (behind chart & tooltip) */}
          <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center">
            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white shadow-[inset_0_2px_6px_rgba(15,23,42,0.05)]">
              <span className="font-cond text-2xl font-bold tracking-tight text-slate-900 leading-none tabular-nums">
                <CountUp value={total} format={pesoCompact} />
              </span>
              <span className="mt-1 text-[11px] font-medium text-slate-400">
                Outstanding
              </span>
            </div>
          </div>

          <div className="relative z-10">
            <PieChart width={176} height={176}>
              <Pie
                data={chartData}
                dataKey="value"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={76}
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
                label={hasData ? renderInnerLabel : false}
                labelLine={false}
                onMouseEnter={(_, idx) => hasData && setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {chartData.map((s, i) => (
                  <Cell key={i} fill={s.color} className="outline-none" />
                ))}
              </Pie>

              {hasData && (
                <Tooltip
                  wrapperStyle={{ zIndex: 30, pointerEvents: 'none' }}
                  formatter={(value) => peso(value)}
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

        {/* Right Stacked Legend matching the reference */}
        <ul className="flex flex-1 flex-col gap-4 pr-2">
          {slices.map((s, idx) => {
            const isSelected = hasData && activeIndex === idx;
            return (
              <li
                key={s.name}
                onMouseEnter={() => hasData && setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`cursor-pointer rounded-lg px-2 py-1 transition-colors ${
                  isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                }`}
              >
                <p className="text-xs font-medium text-slate-400">{s.name}</p>
                <p className="mt-0.5 flex items-center gap-2.5 font-cond text-xl font-bold tabular-nums text-slate-900">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: s.color }}
                  />
                  <CountUp value={s.value} format={pesoCompact} />
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}