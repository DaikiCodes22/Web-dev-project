import { useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Field, Input, Select } from '../ui/Field.jsx';
import { ErrorBox, Notice, Spinner } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { createReturn, getReturnable } from '../../services/store.service.js';
import { errMsg } from '../../services/api.js';
import { peso } from '../../utils/format.js';
import { RETURN_REASON } from '../../utils/returns.js';

const TYPES = /^image\/(jpeg|png|webp)$/;

/** The pharmacy chooses what to return, says why, and can attach photos. Staff review every request. */
export default function ReturnRequestModal({ order, onClose, onSaved }) {
  const { data, error, reload } = useAsync(() => getReturnable(order.id), [order.id]);
  const [qty, setQty] = useState({});
  const [reason, setReason] = useState('damaged');
  const [details, setDetails] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const addFiles = (e) => {
    const chosen = [...e.target.files]; e.target.value = '';
    for (const f of chosen) {
      if (!TYPES.test(f.type)) return setProblem('Photos must be JPG, PNG or WebP.');
      if (f.size > 5 * 1024 * 1024) return setProblem('Each photo must be under 5 MB.');
    }
    if (files.length + chosen.length > 5) return setProblem('You can attach up to 5 photos.');
    setProblem(''); setFiles((cur) => [...cur, ...chosen]);
  };

  if (error) return <Modal title="Request a return" onClose={onClose}><ErrorBox message={error} onRetry={reload} /></Modal>;
  if (!data) return <Modal title="Request a return" onClose={onClose}><Spinner /></Modal>;

  const items = data.items.filter((i) => i.remaining > 0);
  const chosen = items.filter((i) => Number(qty[i.orderItemId]) > 0);
  const estimate = chosen.reduce((s, i) => s + Number(qty[i.orderItemId]) * i.unitPrice, 0);

  const submit = async () => {
    if (!chosen.length) return setProblem('Choose how many units of at least one product you want to return.');
    if (details.trim().length < 10) return setProblem('Please tell us what is wrong (at least 10 characters).');
    setBusy(true); setProblem('');
    try {
      const fd = new FormData();
      fd.append('orderId', order.id); fd.append('reasonType', reason); fd.append('details', details.trim());
      fd.append('items', JSON.stringify(chosen.map((i) => ({ orderItemId: i.orderItemId, quantity: Number(qty[i.orderItemId]) }))));
      files.forEach((f) => fd.append('photos', f));
      onSaved(await createReturn(fd));
    } catch (e) { setProblem(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Modal title="Request a return or refund" subtitle={`Order ${order.orderNo}`} onClose={onClose} width="max-w-[680px]"
      footer={<><span className="text-[13px] text-mut">{estimate > 0 ? `Up to ${peso(estimate, 2)}, subject to review` : ''}</span><div className="flex gap-2"><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy || !items.length} onClick={submit}>{busy ? 'Sending…' : 'Send request'}</Button></div></>}>
      <Notice tone="blue">
        {data.order.daysSinceDelivered != null ? `This order was delivered ${data.order.daysSinceDelivered} day(s) ago. ` : ''}
        Products that arrived damaged can be returned at any time. Other returns are accepted within {data.order.windowDays} days of delivery. Our team reviews every request and decides.
      </Notice>

      {!items.length ? <p className="mt-4 text-[13px] text-mut">Everything on this order is already in a return request.</p> : (
        <div className="mt-4 grid gap-4">
          <div>
            <p className="mb-2 text-[11px] uppercase tracking-[0.08em] text-mut">What are you returning?</p>
            {items.map((i) => (
              <div key={i.orderItemId} className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-line py-2.5 last:border-0">
                <div><p className="font-medium">{i.name}</p><p className="text-xs text-mut">{i.packSize} · {peso(i.unitPrice, 2)} each · you can return up to {i.remaining}</p></div>
                <Input type="number" min="0" max={i.remaining} className="w-24" aria-label={`Units of ${i.name} to return`} value={qty[i.orderItemId] ?? ''} placeholder="0" onChange={(e) => setQty((s) => ({ ...s, [i.orderItemId]: Math.max(0, Math.min(i.remaining, Number(e.target.value) || 0)) || '' }))} />
              </div>
            ))}
          </div>
          <Field label="Why are you returning it?"><Select value={reason} onChange={(e) => setReason(e.target.value)} options={Object.entries(RETURN_REASON).map(([value, label]) => ({ value, label }))} /></Field>
          <Field label="Tell us what happened" hint="The more detail, the faster we can decide."><textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className="w-full rounded-lg border border-line px-3 py-2 text-sm text-ink focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15" placeholder="e.g. Two cartons arrived crushed and the blister packs are torn." /></Field>
          <div>
            <p className="mb-2 text-[13px] text-mut">Photos <span className="text-mut/80">(optional, up to 5. Recommended for damaged goods)</span></p>
            <div className="flex flex-wrap items-center gap-3">
              {previews.map((u, i) => (
                <div key={u} className="relative"><img src={u} alt="Selected" className="h-20 w-20 rounded-lg border border-line object-cover" />
                  <button type="button" aria-label="Remove photo" onClick={() => setFiles((cur) => cur.filter((_, k) => k !== i))} className="absolute -right-1.5 -top-1.5 rounded-full border border-line bg-white p-0.5 text-mut hover:text-bad"><X size={12} /></button></div>
              ))}
              {files.length < 5 && (
                <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-lg border border-dashed border-line bg-row text-mut hover:border-navy/40"><ImagePlus size={22} strokeWidth={1.5} />
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={addFiles} /></label>
              )}
            </div>
          </div>
        </div>
      )}
      {problem && <div className="mt-4"><Notice tone="red">{problem}</Notice></div>}
    </Modal>
  );
}
