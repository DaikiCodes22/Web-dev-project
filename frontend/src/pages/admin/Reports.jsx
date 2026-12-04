import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Package,
  Printer,
  RotateCcw,
  Store,
  TrendingUp,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ExportCsvButton from '../../components/ui/ExportCsvButton.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { ErrorBox, Spinner } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAsync, useDebounced } from '../../hooks/useAsync.js';
import { getReport, listProducts } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';
import { CUSTOMER_STATUS, ORDER_STATUS, STOCK_STATUS, num, peso } from '../../utils/format.js';
import { PAYMENT_METHOD_LABEL, STAFF_RETURN_STATUS } from '../../utils/returns.js';

const REPORT_CATALOG = [
  {
    id: 'sales',
    group: 'Core reports',
    label: 'Sales Report',
    desc: 'Weekly, monthly & yearly sales, gross profit, and order volume',
    icon: BarChart3,
    perm: 'dashboard.view',
  },
  {
    id: 'orders',
    group: 'Core reports',
    label: 'Orders Report',
    desc: 'Wholesale orders, fulfillment status, and invoice balances',
    icon: ClipboardList,
    perm: 'orders.view',
  },
  {
    id: 'pharmacies',
    group: 'Core reports',
    label: 'Pharmacies Report',
    desc: 'Accounts, license expiry dates, total spend, and receivables',
    icon: Store,
    perm: 'customers.view',
  },
  {
    id: 'inventory',
    group: 'Core reports',
    label: 'Inventory Report',
    desc: 'Active SKUs, stock on hand, cost margins, and next expiry',
    icon: Package,
    perm: 'inventory.view',
  },
  {
    id: 'product-sales',
    group: 'Additional insights',
    label: 'Product Sales & Profit',
    desc: 'SKU-level revenue, cost of goods, and gross margin by period',
    icon: TrendingUp,
    perm: 'dashboard.view',
  },
  {
    id: 'expiring',
    group: 'Additional insights',
    label: 'Expiring Batches (FEFO)',
    desc: 'Expired and near-expiry batches with cost value at risk',
    icon: Clock,
    perm: 'inventory.view',
  },
  {
    id: 'low-stock',
    group: 'Additional insights',
    label: 'Low Stock Reorder',
    desc: 'Products below reorder point with shortfall qty & restock cost',
    icon: AlertTriangle,
    perm: 'inventory.view',
  },
  {
    id: 'invoices',
    group: 'Additional insights',
    label: 'Invoices & Aging',
    desc: 'Receivables aging buckets, overdue days, and credits',
    icon: FileText,
    perm: 'finance.view',
  },
  {
    id: 'payments',
    group: 'Additional insights',
    label: 'Payments & Refunds',
    desc: 'Full ledger of incoming payments and outgoing return refunds',
    icon: CreditCard,
    perm: 'finance.view',
  },
  {
    id: 'returns',
    group: 'Additional insights',
    label: 'Returns & Quarantine',
    desc: 'Return requests, refund totals, and quarantine stock counts',
    icon: RotateCcw,
    perm: 'returns.manage',
  },
];

const SALES_PERIODS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const EXPIRING_WINDOWS = [
  { value: '30', label: '≤ 30d' },
  { value: '60', label: '≤ 60d' },
  { value: '90', label: '≤ 90d' },
  { value: '180', label: '≤ 180d' },
];

const INVOICE_STATUSES = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partial' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'paid', label: 'Paid' },
  { value: 'void', label: 'Void' },
];

function formatCell(col, value) {
  if (value === null || value === undefined || value === '') return '—';
  if (col.type === 'currency') return peso(value, 2);
  if (col.type === 'number') return num(value);
  if (col.type === 'percent') return `${value}%`;
  return String(value);
}

function formatSummaryValue(item) {
  if (item.type === 'currency') return peso(item.value, 2);
  if (item.type === 'number') return num(item.value);
  return String(item.value ?? '—');
}

export default function Reports() {
  const { can } = useAuth();
  const availableReports = useMemo(
    () => REPORT_CATALOG.filter((r) => !r.perm || can(r.perm)),
    [can]
  );

  const [type, setType] = useState(() => availableReports[0]?.id || 'sales');
  const [period, setPeriod] = useState('monthly');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [direction, setDirection] = useState('');
  const [method, setMethod] = useState('');
  const [days, setDays] = useState('90');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [exportError, setExportError] = useState('');
  const dq = useDebounced(q);

  useEffect(() => {
    setQ('');
    setStatus('');
    setCategory('');
    setStockStatus('');
    setDirection('');
    setMethod('');
    setFrom('');
    setTo('');
    setExportError('');
  }, [type]);

  const catQuery = useAsync(() => listProducts({ limit: 1 }), []);
  const categories = catQuery.data?.meta?.categories || [];

  const params = useMemo(() => {
    const out = {};
    if (type === 'sales') {
      out.period = period;
      if (from) out.from = from;
      if (to) out.to = to;
    } else if (type === 'product-sales') {
      out.period = period;
      if (category) out.category = category;
    } else if (type === 'orders') {
      if (status) out.status = status;
      if (dq) out.q = dq;
      if (from) out.from = from;
      if (to) out.to = to;
    } else if (type === 'pharmacies') {
      if (status) out.status = status;
      if (dq) out.q = dq;
    } else if (type === 'inventory') {
      if (category) out.category = category;
      if (stockStatus) out.stockStatus = stockStatus;
      if (dq) out.q = dq;
    } else if (type === 'expiring') {
      out.days = days;
    } else if (type === 'invoices') {
      if (status) out.status = status;
      if (dq) out.q = dq;
    } else if (type === 'payments') {
      if (direction) out.direction = direction;
      if (method) out.method = method;
      if (dq) out.q = dq;
      if (from) out.from = from;
      if (to) out.to = to;
    } else if (type === 'returns') {
      if (status) out.status = status;
      if (dq) out.q = dq;
      if (from) out.from = from;
      if (to) out.to = to;
    }
    return out;
  }, [type, period, dq, status, category, stockStatus, direction, method, days, from, to]);

  const { data: report, loading, error, reload } = useAsync(
    () => getReport(type, params),
    [type, JSON.stringify(params)]
  );

  const activeMeta = availableReports.find((r) => r.id === type) || availableReports[0];
  const groups = ['Core reports', 'Additional insights'];

  return (
    <div className="grid gap-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-cond text-[30px] font-semibold leading-none">Reports &amp; Exports</h1>
          <p className="mt-1.5 text-[13px] text-mut">
            Generate, preview, and export CSV or printable reports across orders, pharmacies, inventory, sales, and finance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="md"
            variant="secondary"
            pill
            onClick={() => window.print()}
            disabled={!report}
          >
            <Printer size={15} />
            Print / Save PDF
          </Button>
          <ExportCsvButton
            type={type}
            params={params}
            variant="primary"
            size="md"
            pill
            label="Export CSV"
            onError={(e) => setExportError(errMsg(e))}
          />
        </div>
      </div>

      {/* Report Selector Grid */}
      <div className="grid gap-4 print:hidden">
        {groups.map((groupName) => {
          const items = availableReports.filter((r) => r.group === groupName);
          if (!items.length) return null;
          return (
            <div key={groupName} className="grid gap-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mut">
                {groupName}
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const selected = item.id === type;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setType(item.id)}
                      className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-[#1B3A8F] bg-[#EFF6FF] shadow-sm'
                          : 'border-line bg-white hover:border-[#BFDBFE] hover:bg-row/60'
                      }`}
                    >
                      <span
                        className={`grid h-8 w-8 place-items-center rounded-lg ${
                          selected
                            ? 'bg-[#1B3A8F] text-white'
                            : 'border border-line bg-row text-[#1B3A8F]'
                        }`}
                      >
                        <Icon size={16} strokeWidth={1.8} />
                      </span>
                      <div>
                        <p className={`text-[13px] font-semibold ${selected ? 'text-[#1B3A8F]' : 'text-ink'}`}>
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-mut">{item.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Printable Report Header (shown on print + clean screen title) */}
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#EFF6FF] text-[#1B3A8F] print:hidden">
              <FileSpreadsheet size={18} />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold text-ink">{report?.title || activeMeta?.label}</h2>
              <p className="text-xs text-mut">{report?.subtitle || activeMeta?.desc}</p>
            </div>
          </div>

          {report && (
            <span className="rounded-full bg-row px-3 py-1 text-xs font-medium text-mut tabular-nums">
              {num(report.rows.length)} record{report.rows.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {/* Contextual Filters Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-row/40 px-5 py-3.5 print:hidden">
          {type === 'sales' && (
            <>
              <Segmented label="Sales report period" value={period} onChange={setPeriod} options={SALES_PERIODS} />
              <div className="flex items-center gap-2">
                <Input type="date" className="w-36" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
                <span className="text-xs text-mut">to</span>
                <Input type="date" className="w-36" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
              </div>
            </>
          )}

          {type === 'product-sales' && (
            <>
              <Segmented label="Product sales period" value={period} onChange={setPeriod} options={SALES_PERIODS} />
              <Select className="w-full sm:w-48" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="All categories" options={categories} aria-label="Category" />
            </>
          )}

          {type === 'orders' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <Input className="w-full sm:w-64" placeholder="Search order no. or pharmacy" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
                <Select className="w-full sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))} aria-label="Order status" />
              </div>
              <div className="flex items-center gap-2">
                <Input type="date" className="w-36" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
                <span className="text-xs text-mut">to</span>
                <Input type="date" className="w-36" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
              </div>
            </>
          )}

          {type === 'pharmacies' && (
            <>
              <Input className="w-full sm:w-72" placeholder="Search pharmacy, TIN, license or city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pharmacies" />
              <Select className="w-full sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={Object.entries(CUSTOMER_STATUS).map(([value, s]) => ({ value, label: s.label }))} aria-label="Account status" />
            </>
          )}

          {type === 'inventory' && (
            <>
              <Input className="w-full sm:w-72" placeholder="Search product, SKU or generic name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search inventory" />
              <div className="flex flex-wrap items-center gap-2.5">
                <Select className="w-full sm:w-48" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="All categories" options={categories} aria-label="Category" />
                <Select className="w-full sm:w-44" value={stockStatus} onChange={(e) => setStockStatus(e.target.value)} placeholder="All stock statuses" options={Object.entries(STOCK_STATUS).map(([value, s]) => ({ value, label: s.label }))} aria-label="Stock status" />
              </div>
            </>
          )}

          {type === 'expiring' && (
            <>
              <span className="text-xs font-medium text-mut">Expiry horizon window</span>
              <Segmented label="Expiry horizon" value={days} onChange={setDays} options={EXPIRING_WINDOWS} />
            </>
          )}

          {type === 'low-stock' && (
            <span className="text-xs text-mut">Showing all active SKUs where on-hand stock is below reorder point.</span>
          )}

          {type === 'invoices' && (
            <>
              <Input className="w-full sm:w-72" placeholder="Search invoice, order or pharmacy" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search invoices" />
              <Select className="w-full sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={INVOICE_STATUSES} aria-label="Invoice status" />
            </>
          )}

          {type === 'payments' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <Segmented label="Direction" value={direction} onChange={setDirection} options={[{ value: '', label: 'All' }, { value: 'in', label: 'Incoming' }, { value: 'out', label: 'Outgoing' }]} />
                <Select className="w-full sm:w-44" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="All methods" options={Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => ({ value, label }))} aria-label="Method" />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Input className="w-full sm:w-60" placeholder="Search invoice, order or pharmacy" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search payments" />
                <div className="flex items-center gap-2">
                  <Input type="date" className="w-36" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
                  <span className="text-xs text-mut">to</span>
                  <Input type="date" className="w-36" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
                </div>
              </div>
            </>
          )}

          {type === 'returns' && (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <Input className="w-full sm:w-64" placeholder="Search return, order or pharmacy" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search returns" />
                <Select className="w-full sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={Object.entries(STAFF_RETURN_STATUS).map(([value, s]) => ({ value, label: s.label }))} aria-label="Return status" />
              </div>
              <div className="flex items-center gap-2">
                <Input type="date" className="w-36" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
                <span className="text-xs text-mut">to</span>
                <Input type="date" className="w-36" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
              </div>
            </>
          )}
        </div>

        {/* Summary KPI Strip */}
        {report?.summary?.length > 0 && (
          <div className="grid gap-3 border-b border-line px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
            {report.summary.map((s) => (
              <div key={s.label} className="rounded-xl border border-line bg-row/50 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-mut">{s.label}</p>
                <p className="mt-1 font-cond text-2xl font-bold leading-none text-ink tabular-nums">
                  {formatSummaryValue(s)}
                </p>
              </div>
            ))}
          </div>
        )}

        {(error || exportError) && (
          <div className="p-4">
            <ErrorBox message={exportError || error} onRetry={reload} />
          </div>
        )}

        {loading && !report ? (
          <Spinner label="Generating report…" />
        ) : report ? (
          <div className={`overflow-x-auto ${loading ? 'opacity-60 transition-opacity' : ''}`}>
            <table className="w-full min-w-[780px] text-left">
              <thead>
                <tr className="border-b border-line bg-row/30">
                  {report.columns.map((c) => (
                    <th
                      key={c.key}
                      className={`whitespace-nowrap px-4 py-3 text-[11px] font-medium uppercase tracking-[0.08em] text-mut ${
                        ['number', 'currency', 'percent'].includes(c.type) ? 'text-right' : ''
                      }`}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row, idx) => (
                  <tr key={idx} className="border-b border-dashed border-line last:border-0 hover:bg-row/40">
                    {report.columns.map((c) => (
                      <td
                        key={c.key}
                        className={`whitespace-nowrap px-4 py-3 text-[13px] ${
                          ['number', 'currency', 'percent'].includes(c.type) ? 'text-right tabular-nums' : ''
                        }`}
                      >
                        {formatCell(c, row[c.key])}
                      </td>
                    ))}
                  </tr>
                ))}
                {report.rows.length === 0 && (
                  <tr>
                    <td colSpan={report.columns.length} className="px-6 py-12 text-center text-mut">
                      No records match these report filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
