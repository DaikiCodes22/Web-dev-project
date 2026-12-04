import { Link } from 'react-router-dom';
import { ShoppingBag, Tag, TrendingUp, Users } from 'lucide-react';
import KpiCard from '../../components/dashboard/KpiCard.jsx';
import SalesChartCard from '../../components/dashboard/SalesChartCard.jsx';
import ProfitTrendCard from '../../components/dashboard/ProfitTrendCard.jsx';
import PipelineCard from '../../components/dashboard/PipelineCard.jsx';
import ReceivablesCard from '../../components/dashboard/ReceivablesCard.jsx';
import ExpiryCard from '../../components/dashboard/ExpiryCard.jsx';
import LowStockCard from '../../components/dashboard/LowStockCard.jsx';
import BestSellersTable from '../../components/dashboard/BestSellersTable.jsx';
import RecentOrdersTable from '../../components/dashboard/RecentOrdersTable.jsx';
import { ErrorBox, Spinner } from '../../components/ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getDashboard } from '../../services/admin.service.js';
import { num, pesoCompact } from '../../utils/format.js';

export default function AdminDashboard() {
  const { data: d, loading, error, reload } = useAsync(getDashboard, []);
  const k = d?.kpis || {};

  // Safe fallbacks so the UI renders cleanly while transitioning backend KPI keys
  const totalOrders = k.totalOrders?.count ?? k.pendingOrders?.count ?? 0;
  const ordersChange = k.totalOrders?.changePct ?? k.pendingOrders?.changePct ?? 0;

  const totalSales = k.totalSales?.amount ?? k.receivables?.outstanding ?? 0;
  const salesChange = k.totalSales?.changePct ?? k.receivables?.changePct ?? 0;

  const totalCustomers = k.totalCustomers?.count ?? 0;
  const customersChange = k.totalCustomers?.changePct ?? null;

  const profit = k.profit?.amount ?? 0;
  const profitChange = k.profit?.changePct ?? 0;

  return (
    <div className="grid gap-5">
      {/* Top Page Header */}
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-cond text-[30px] font-semibold leading-none text-ink">
            Overview
          </h1>
          <p className="mt-1 text-xs text-mut">
            Wholesale distribution performance & inventory telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/reports"
            className="rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-row"
          >
            Export reports
          </Link>
          <Link
            to="/admin/customers?new=1"
            className="rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy/90"
          >
            + Add pharmacy
          </Link>
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !d && <Spinner />}

      {d && (
        <>
          {/* Row 1: 4 Overview KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total Orders"
              icon={ShoppingBag}
              rawValue={totalOrders}
              format={num}
              changePct={ordersChange}
              delay="0ms"
            />
            <KpiCard
              label="Total Sales"
              icon={Tag}
              rawValue={totalSales}
              format={pesoCompact}
              changePct={salesChange}
              delay="60ms"
            />
            <KpiCard
              label="Total Customers"
              icon={Users}
              rawValue={totalCustomers}
              format={num}
              changePct={customersChange}
              delay="120ms"
            />
            <KpiCard
              label="Profit"
              icon={TrendingUp}
              rawValue={profit}
              format={pesoCompact}
              changePct={profitChange}
              delay="180ms"
            />
          </div>

          {/* Row 2: Total Sales (Bar) & Profit Trend (Line/Area) */}
          <div className="animate-dash-in grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]" style={{ '--delay': '180ms' }}>
            <SalesChartCard />
            <ProfitTrendCard
              total={d.profitTrend?.total ?? profit}
              changePct={d.profitTrend?.changePct ?? profitChange}
              points={d.profitTrend?.points || []}
            />
          </div>

          {/* Row 4: Expiry Radar (FEFO) & Low Stock */}
          <div className="animate-dash-in grid gap-4 lg:grid-cols-[minmax(380px,420px)_minmax(0,1fr)]" style={{ '--delay': '240ms' }}>
            <ExpiryCard fefo={d.fefo} />
            <LowStockCard lowStock={d.lowStock} />
          </div>

          {/* Row 5 & 6: Best Sellers & Recent Orders */}
          <div className="animate-dash-in grid gap-5" style={{ '--delay': '300ms' }}>
            <BestSellersTable products={d.bestSellers} />
            <RecentOrdersTable orders={d.recentOrders ?? d.priorityOrders ?? []} />
          </div>
        </>
      )}
    </div>
  );
}
