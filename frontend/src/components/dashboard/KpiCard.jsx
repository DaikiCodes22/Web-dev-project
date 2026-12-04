import { Info } from 'lucide-react';
import Card from '../ui/Card.jsx';
import CountUp from '../ui/CountUp.jsx';

export default function KpiCard({
  label,
  icon: Icon,
  value,
  rawValue,
  format = (v) => v,
  changePct,
  badWhenUp = false,
  sub = 'from last month',
  tooltip,
  delay = '0ms',
}) {
  const hasChange = changePct != null;
  const up = changePct > 0;
  const isPositive = up ? !badWhenUp : changePct < 0 ? badWhenUp : null;

  const deltaColor =
    isPositive === null
      ? 'text-mut'
      : isPositive
      ? 'text-emerald-600'
      : 'text-rose-600';

  return (
    <Card
      style={{ '--delay': delay }}
      className="animate-dash-in flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      {/* Top Row: Small Icon Box + Label on left, Info icon on right */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {Icon && (
            <span className="grid h-6 w-6 place-items-center rounded-md border border-line bg-slate-50 text-[#1B3A8F]">
              <Icon size={13} strokeWidth={2} aria-hidden="true" />
            </span>
          )}
          <h3 className="text-[13px] font-medium text-mut">{label}</h3>
        </div>

        <span title={tooltip || label} className="text-slate-400 hover:text-slate-600">
          <Info size={14} strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>

      {/* Bottom Row: Bold Figure + Inline Delta */}
      <div>
        <div className="font-cond text-[28px] font-bold leading-tight tracking-tight text-ink tabular-nums">
          {rawValue != null ? <CountUp value={rawValue} format={format} /> : value}
        </div>

        <p className="mt-1.5 text-xs text-mut">
          {hasChange ? (
            <>
              <span className={`font-semibold tabular-nums ${deltaColor}`}>
                {up ? '+' : ''}
                <CountUp value={changePct} duration={750} />%
              </span>{' '}
              {sub}
            </>
          ) : (
            sub
          )}
        </p>
      </div>
    </Card>
  );
}