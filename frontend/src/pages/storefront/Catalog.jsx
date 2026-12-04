import { useEffect, useState } from 'react';
import { ArrowDownWideNarrow, Check, PackageCheck, Plus, Search, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ProductImage from '../../components/ui/ProductImage.jsx';
import { Input } from '../../components/ui/Field.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { ErrorBox, Spinner } from '../../components/ui/States.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useAsync, useDebounced } from '../../hooks/useAsync.js';
import { getCatalog } from '../../services/store.service.js';
import { peso } from '../../utils/format.js';

const LIMIT = 12;
const AVAIL = { in_stock: ['green', 'In stock'], low_stock: ['black', 'Low stock'], out_of_stock: ['red', 'Out of stock'] };

function ProductCard({ p, canOrder }) {
  const { add, items } = useCart();
  const [qty, setQty] = useState(10);
  const inCart = items.find((i) => i.productId === p.id)?.quantity || 0;
  const [tone, label] = AVAIL[p.availability] || AVAIL.in_stock;
  return (
    <Card className="group flex flex-col overflow-hidden rounded-2xl border-[#e8edf2] p-0 shadow-[0_2px_12px_rgba(15,35,60,0.025)] transition duration-200 hover:-translate-y-1 hover:border-[#cbdde7] hover:shadow-[0_14px_32px_rgba(15,35,60,0.08)]">
      <div className="relative grid aspect-[1.14/1] place-items-center bg-[#EFF5FF] p-6 sm:p-8">
        <ProductImage src={p.imageUrl} alt={p.name} size={176} className="!h-full !w-full rounded-xl border-0 bg-transparent object-contain mix-blend-multiply" />
        {p.discountPct > 0 && <span className="absolute left-4 top-4 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#1B3A8F]">Save {p.discountPct}%</span>}
        <span className={`absolute right-4 top-4 h-2 w-2 rounded-full ${p.availability === 'out_of_stock' ? 'bg-[#dc6b64]' : p.availability === 'low_stock' ? 'bg-[#e7a94e]' : 'bg-[#54a77d]'}`} title={label} />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#87939e]">{p.dosageForm || 'Pharmacy essential'}</span>
          <Badge tone={tone}>{label}</Badge>
        </div>
        <h3 className="min-h-11 text-[15px] font-semibold leading-5 text-ink">{p.name}</h3>
        <p className="mt-1 text-xs text-[#89949d]">{[p.packSize, p.sku].filter(Boolean).join(' · ')}</p>
        <div className="mt-4 flex items-end justify-between gap-2 border-t border-[#edf0f2] pt-4">
          <div><p className="text-[10px] font-medium uppercase tracking-wider text-mut">Your price</p><span className="mt-0.5 block text-lg font-semibold tracking-tight text-[#0B1E4B]">{peso(p.yourPrice, 2)}</span></div>
          {p.discountPct > 0 && <s className="mb-1 text-xs text-[#9ba5ad]">{peso(p.unitPrice, 2)}</s>}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Input type="number" min="1" max={p.sellableStock} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="h-10 w-[72px] rounded-xl border-[#e4e9ec] text-center" aria-label={`Quantity of ${p.name}`} disabled={!canOrder || p.availability === 'out_of_stock'} />
          <Button variant="primary" className="h-10 flex-1 justify-center rounded-xl bg-[#1B3A8F] text-xs hover:bg-[#16368A]" disabled={!canOrder || p.availability === 'out_of_stock'} onClick={() => add(p, qty)}>
            {inCart ? <><Check size={15} /> Added ({inCart})</> : <><Plus size={15} /> Add to order</>}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function Catalog() {
  const { pharmacy } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  useEffect(() => setPage(1), [dq]);
  const { data, error, loading, reload } = useAsync(() => getCatalog({ q: dq, page, limit: LIMIT }), [dq, page]);
  const canOrder = pharmacy?.status === 'active';
  const total = data?.meta.total || 0;
  const from = total ? (page - 1) * LIMIT + 1 : 0;
  const to = Math.min(page * LIMIT, total);

  return (
    <div className="bg-white pb-16">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#EFF5FF] via-[#E8F0FF] to-[#DCE8FF]">
        <div className="absolute -right-24 -top-36 -z-10 h-[460px] w-[460px] rounded-full border border-[#1B3A8F]/10" />
        <div className="absolute -right-8 -top-20 -z-10 h-[330px] w-[330px] rounded-full border border-[#1B3A8F]/10" />
        <div className="mx-auto flex min-h-[270px] max-w-[1200px] flex-col justify-center px-5 py-12 sm:min-h-[320px] sm:px-8 lg:px-12">
          <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1B3A8F]"><Sparkles size={14} /> APD Pharmacy Wholesale</div>
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-[#0B1E4B] sm:text-5xl">Carefully sourced.<br className="hidden sm:block" /> Ready for your shelves.</h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-[#5B6780] sm:text-[15px]">A dependable range of pharmacy essentials, with transparent wholesale pricing and verified supply.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#1B3A8F]">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} /> Licensed supply</span><span className="inline-flex items-center gap-1.5"><PackageCheck size={15} /> Batch traceability</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pt-9 sm:px-8 sm:pt-12 lg:px-12">
        <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1B3A8F]">The collection</div><h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.035em] text-ink">Shop products</h2><p className="mt-1 text-sm text-mut">Browse the range and build your next order.</p></div>
          <label className="relative block w-full sm:max-w-[340px]">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8b999f]" size={17} />
            <Input className="h-12 rounded-full border-[#DCE4F0] bg-[#F8FAFF] pl-11 pr-4 text-sm focus:border-[#2563EB] focus:ring-[#2563EB]/15" placeholder="Search medicines, brands, SKU..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
          </label>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-[#edf0f1] py-3.5">
          <p className="text-xs text-mut">{data ? <>Showing <span className="font-semibold text-ink">{from}–{to}</span> of <span className="font-semibold text-ink">{total}</span> products</> : 'Curated pharmacy essentials'}</p>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-mut"><ArrowDownWideNarrow size={14} /> Wholesale pricing</span>
        </div>

        {error && <ErrorBox message={error} onRetry={reload} />}
        {loading && !data && <Spinner />}
        <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>{data?.data.map((p) => <ProductCard key={p.id} p={p} canOrder={canOrder} />)}</div>
        {data && !data.data.length && <div className="py-20 text-center"><SlidersHorizontal className="mx-auto text-mut" size={24} /><p className="mt-3 text-sm font-medium text-ink">No products found</p><p className="mt-1 text-xs text-mut">Try another product name or SKU.</p></div>}
        {data && <div className="mt-7"><Card className="rounded-xl border-[#edf0f1]"><Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="products" /></Card></div>}
      </section>
    </div>
  );
}
