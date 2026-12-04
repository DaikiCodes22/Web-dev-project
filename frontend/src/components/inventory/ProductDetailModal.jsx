import { useState } from 'react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import ProductImage from '../ui/ProductImage.jsx';
import { Field, Input } from '../ui/Field.jsx';
import { Notice, Spinner } from '../ui/States.jsx';
import { IMAGE_TYPES, MAX_IMAGE_MB } from './ProductFormModal.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { addBatch, getProduct, listBatches, removeProductImage, uploadProductImage } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';
import { STOCK_STATUS, fmtDate, num, peso } from '../../utils/format.js';

const Row = ({ k, children }) => (
  <div className="flex justify-between gap-4 border-b border-dashed border-line py-2 text-[13px] last:border-0"><dt className="text-mut">{k}</dt><dd className="text-right font-medium">{children ?? '—'}</dd></div>
);

/** Everything about one product: photo, details, stock, batches and receiving new stock. */
export default function ProductDetailModal({ product, onClose, onChanged }) {
  const [p, setP] = useState(product);
  const batches = useAsync(() => listBatches(p.id), [p.id]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState({ batchNumber: '', expiryDate: '', quantity: '', costPrice: '' });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const status = STOCK_STATUS[p.stockStatus] || STOCK_STATUS.healthy;
  const margin = p.unitCost != null && p.unitPrice ? Math.round(((p.unitPrice - p.unitCost) / p.unitPrice) * 100) : null;

  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); onChanged(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const onFile = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.test(file.type)) return setError('Use a JPG, PNG or WebP image.');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`The image must be under ${MAX_IMAGE_MB} MB.`);
    run(async () => setP(await uploadProductImage(p.id, file)));
  };
  const onRemoveImage = () => window.confirm('Remove this photo?') && run(async () => setP(await removeProductImage(p.id)));

  const receive = () => {
    if (!f.batchNumber.trim() || !f.expiryDate || !(Number(f.quantity) > 0)) return setError('Enter a batch number, an expiry date and a quantity.');
    run(async () => {
      await addBatch(p.id, { ...f, quantity: Number(f.quantity), costPrice: f.costPrice ? Number(f.costPrice) : undefined });
      setF({ batchNumber: '', expiryDate: '', quantity: '', costPrice: '' });
      batches.reload();
      setP(await getProduct(p.id)); // stock figures changed
    });
  };

  return (
    <Modal title={p.name} subtitle={`${p.sku}${p.category ? ` · ${p.category}` : ''}`} onClose={onClose} width="max-w-[900px]">
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <div className="grid content-start gap-2.5">
          <ProductImage src={p.imageUrl} alt={p.name} size={200} className="!rounded-xl" />
          <div className="flex flex-wrap gap-2">
            <label className={`cursor-pointer rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-row ${busy ? 'pointer-events-none opacity-50' : ''}`}>
              {p.imageUrl ? 'Replace photo' : 'Upload photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={busy} />
            </label>
            {p.imageUrl && <Button size="sm" variant="danger" disabled={busy} onClick={onRemoveImage}>Remove</Button>}
          </div>
          <p className="text-xs text-mut">JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB.</p>
        </div>

        <dl className="grid content-start gap-x-8 sm:grid-cols-2">
          <div>
            <Row k="Generic name">{p.genericName}</Row>
            <Row k="Strength">{p.strength}</Row>
            <Row k="Dosage form">{p.dosageForm}</Row>
            <Row k="Pack size">{p.packSize}</Row>
            <Row k="Manufacturer">{p.manufacturer}</Row>
            <Row k="Prescription">{p.requiresPrescription ? <Badge tone="blue">Rx only</Badge> : 'Not required'}</Row>
          </div>
          <div>
            <Row k="List price">{peso(p.unitPrice, 2)}</Row>
            <Row k="Cost per pack">{p.unitCost != null ? `${peso(p.unitCost, 2)}${margin != null ? ` · ${margin}% margin` : ''}` : null}</Row>
            <Row k="On hand">{num(p.onHand)}</Row>
            <Row k="Sellable now">{num(p.sellableStock)}</Row>
            <Row k="Reorder at">{num(p.reorderPoint)}</Row>
            <Row k="Status"><Badge tone={status.tone}>{status.label}</Badge></Row>
          </div>
        </dl>
      </div>
      {error && <div className="mt-4"><Notice tone="red">{error}</Notice></div>}

      <p className="mb-2 mt-7 text-[11px] uppercase tracking-[0.08em] text-mut">Batches (oldest expiry ships first)</p>
      {batches.loading && !batches.data ? <Spinner /> : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead><tr className="border-b border-line bg-row text-[11px] uppercase tracking-[0.08em] text-mut">
              {['Batch', 'Received', 'Expiry', 'Available / received', 'Cost'].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}
            </tr></thead>
            <tbody>
              {(batches.data || []).map((b) => (
                <tr key={b.id} className="border-b border-dashed border-line last:border-0">
                  <td className="px-4 py-2.5 font-medium">{b.batchNumber}</td>
                  <td className="px-4 py-2.5 text-mut">{fmtDate(b.receivedAt)}</td>
                  <td className="px-4 py-2.5">{fmtDate(b.expiryDate)} <Badge className="ml-1" tone={b.daysLeft < 0 ? 'red' : b.daysLeft <= 30 ? 'red' : b.daysLeft <= 60 ? 'blue' : 'green'}>{b.daysLeft < 0 ? 'Expired' : `${b.daysLeft} days`}</Badge></td>
                  <td className="px-4 py-2.5">{num(b.qtyAvailable)} / {num(b.qtyReceived)}</td>
                  <td className="px-4 py-2.5 text-mut">{b.costPrice != null ? peso(b.costPrice, 2) : '—'}</td>
                </tr>
              ))}
              {batches.data && !batches.data.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-mut">No batches received yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <p className="mb-2 mt-6 text-[11px] uppercase tracking-[0.08em] text-mut">Receive new stock</p>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Batch number"><Input value={f.batchNumber} onChange={set('batchNumber')} /></Field>
        <Field label="Expiry date"><Input type="date" value={f.expiryDate} onChange={set('expiryDate')} /></Field>
        <Field label="Quantity"><Input type="number" min="1" value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Cost per pack (₱)"><Input type="number" min="0" step="0.01" value={f.costPrice} onChange={set('costPrice')} /></Field>
      </div>
      <div className="mt-3 flex justify-end"><Button variant="primary" disabled={busy} onClick={receive}>{busy ? 'Saving…' : 'Receive batch'}</Button></div>
    </Modal>
  );
}
