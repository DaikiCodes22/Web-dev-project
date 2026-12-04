import { useEffect, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import ExportCsvButton from '../../components/ui/ExportCsvButton.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import ProductImage from '../../components/ui/ProductImage.jsx';
import { ErrorBox } from '../../components/ui/States.jsx';
import ProductFormModal from '../../components/inventory/ProductFormModal.jsx';
import ProductDetailModal from '../../components/inventory/ProductDetailModal.jsx';
import { useAsync, useDebounced } from '../../hooks/useAsync.js';
import { listProducts } from '../../services/admin.service.js';
import { STOCK_STATUS, fmtDate, num, peso } from '../../utils/format.js';

const LIMIT = 12;

export default function ManageInventory() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState(null);
  const dq = useDebounced(q);
  useEffect(() => setPage(1), [dq, category]);
  const { data, error, loading, reload } = useAsync(() => listProducts({ q: dq, category, page, limit: LIMIT }), [dq, category, page]);

  const columns = [
    { header: 'Product', render: (p) => (
      <button onClick={() => setDetail(p)} className="flex items-center gap-3.5 text-left" aria-label={`View details of ${p.name}`}>
        <ProductImage src={p.imageUrl} alt="" size={44} />
        <span>
          <span className="block font-medium hover:underline">{p.name}</span>
          <span className="block text-xs text-mut">{[p.dosageForm, p.strength, p.packSize].filter(Boolean).join(' · ')}{p.requiresPrescription ? ' · Rx' : ''}</span>
        </span>
      </button>) },
    { header: 'SKU', render: (p) => <span className="text-mut">{p.sku}</span> },
    { header: 'Category', render: (p) => p.category || <span className="text-mut">—</span> },
    { header: 'List price', align: 'right', render: (p) => peso(p.unitPrice, 2) },
    { header: 'On hand', align: 'right', render: (p) => <span className={p.onHand < p.reorderPoint ? 'font-medium text-bad' : ''}>{num(p.onHand)}</span> },
    { header: 'Reorder at', align: 'right', render: (p) => num(p.reorderPoint) },
    { header: 'Next expiry', render: (p) => (p.nextExpiry ? <div>{fmtDate(p.nextExpiry)}<p className="text-xs text-mut">{p.nextExpiryDays} days</p></div> : '—') },
    { header: 'Status', render: (p) => { const s = STOCK_STATUS[p.stockStatus] || STOCK_STATUS.healthy; return <Badge tone={s.tone}>{s.label}</Badge>; } },
    { header: '', render: (p) => <Button size="sm" onClick={() => setDetail(p)}>Details</Button> },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">Inventory & batches</h1><p className="mt-1.5 text-[13px] text-mut">Click a product to see its photo, details and batches. The oldest expiry ships first.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportCsvButton type="inventory" params={{ q: dq, category }} pill />
          <Button variant="primary" pill onClick={() => setAdding(true)}>+ Add product</Button>
        </div>
      </div>
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <Input className="w-full sm:w-72" placeholder="Search product, SKU or generic name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
          <Select className="w-full sm:w-48" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="All categories" options={data?.meta.categories || []} aria-label="Category" />
        </div>
        {error && <div className="px-4 pb-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}><DataTable columns={columns} rows={data?.data || []} minWidth={1060} empty="No products found." /></div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="products" />}
      </Card>
      {adding && <ProductFormModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {detail && <ProductDetailModal product={detail} onClose={() => setDetail(null)} onChanged={reload} />}
    </div>
  );
}
