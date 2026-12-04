import { useState } from 'react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Field, Input } from '../ui/Field.jsx';
import { Notice, Spinner } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { addBatch, listBatches } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';
import { fmtDate, num } from '../../utils/format.js';

export default function BatchModal({ product, onClose, onChanged }) {
  const { data: batches, loading, reload } = useAsync(() => listBatches(product.id), [product.id]);
  const [f, setF] = useState({ batchNumber: '', expiryDate: '', quantity: '', costPrice: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const save = async () => {
    if (!f.batchNumber.trim() || !f.expiryDate || !(Number(f.quantity) > 0)) return setError('Enter a batch number, an expiry date and a quantity');
    setSaving(true); setError('');
    try {
      await addBatch(product.id, { ...f, quantity: Number(f.quantity), costPrice: f.costPrice ? Number(f.costPrice) : undefined });
      setF({ batchNumber: '', expiryDate: '', quantity: '', costPrice: '' }); reload(); onChanged();
    } catch (e) { setError(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal title={product.name} subtitle={`${product.sku} · stock is picked first-expired, first-out`} onClose={onClose}>
      <p className="mb-2 text-[11px] uppercase tracking-[0.08em] text-mut">Batches on hand</p>
      {loading && !batches ? <Spinner /> : (
        <ul className="mb-6">
          {(batches || []).length === 0 && <li className="py-3 text-mut">No batches received yet.</li>}
          {(batches || []).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 border-b border-dashed border-line py-2.5 last:border-0">
              <div><p className="font-medium">Batch {b.batchNumber}</p><p className="text-xs text-mut">{num(b.qtyAvailable)} of {num(b.qtyReceived)} units · expires {fmtDate(b.expiryDate)}</p></div>
              <Badge tone={b.daysLeft < 0 ? 'red' : b.daysLeft <= 30 ? 'red' : b.daysLeft <= 60 ? 'blue' : 'green'}>{b.daysLeft < 0 ? 'Expired' : `${b.daysLeft} days`}</Badge>
            </li>
          ))}
        </ul>
      )}
      <p className="mb-2 text-[11px] uppercase tracking-[0.08em] text-mut">Receive new stock</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Batch number"><Input value={f.batchNumber} onChange={set('batchNumber')} /></Field>
        <Field label="Expiry date"><Input type="date" value={f.expiryDate} onChange={set('expiryDate')} /></Field>
        <Field label="Quantity received"><Input type="number" min="1" value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Cost per pack (₱, optional)"><Input type="number" min="0" step="0.01" value={f.costPrice} onChange={set('costPrice')} /></Field>
      </div>
      {error && <div className="mt-3"><Notice tone="red">{error}</Notice></div>}
      <div className="mt-4 flex justify-end"><Button variant="primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Receive batch'}</Button></div>
    </Modal>
  );
}
