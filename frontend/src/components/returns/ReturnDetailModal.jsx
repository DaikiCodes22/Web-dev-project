import { useEffect, useState } from 'react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Field, Input, Select } from '../ui/Field.jsx';
import { ErrorBox, Notice, Spinner } from '../ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { approveReturn, getReturn, receiveReturn, rejectReturn, resolveReturn, returnPhotoUrl } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';
import { fmtDate, num, peso } from '../../utils/format.js';
import { RETURN_REASON, STAFF_RETURN_STATUS, dt } from '../../utils/returns.js';

const Row = ({ k, children }) => (
  <div className="flex justify-between gap-4 border-b border-dashed border-line py-2 text-[13px] last:border-0"><dt className="text-mut">{k}</dt><dd className="text-right font-medium">{children ?? '—'}</dd></div>
);
const Section = ({ title, children }) => (<section className="mt-6"><p className="mb-2 text-[11px] uppercase tracking-[0.08em] text-mut">{title}</p>{children}</section>);

/** Evidence photos are private, so they are fetched with the login token and shown from blob URLs */
function Photos({ ret }) {
  const [urls, setUrls] = useState({});
  useEffect(() => {
    let live = true; const made = [];
    ret.photos.forEach(async (p) => {
      try { const u = await returnPhotoUrl(ret.id, p.id); made.push(u); if (live) setUrls((s) => ({ ...s, [p.id]: u })); } catch { /* shown as a placeholder */ }
    });
    return () => { live = false; made.forEach((u) => URL.revokeObjectURL(u)); };
  }, [ret.id, ret.photos]);
  if (!ret.photos.length) return <p className="text-[13px] text-mut">No photos were attached.</p>;
  return (
    <div className="flex flex-wrap gap-3">
      {ret.photos.map((p) => (urls[p.id]
        ? <a key={p.id} href={urls[p.id]} target="_blank" rel="noreferrer"><img src={urls[p.id]} alt="Evidence from the pharmacy" className="h-28 w-28 rounded-lg border border-line object-cover" /></a>
        : <div key={p.id} className="grid h-28 w-28 place-items-center rounded-lg border border-line bg-row text-xs text-mut">Loading…</div>))}
    </div>
  );
}

export default function ReturnDetailModal({ returnId, onClose, onChanged }) {
  const { data: ret, error, loading, reload } = useAsync(() => getReturn(returnId), [returnId]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [refund, setRefund] = useState('');
  const [collect, setCollect] = useState(true);
  const [note, setNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [got, setGot] = useState({});
  const [dec, setDec] = useState({});

  useEffect(() => { if (ret && refund === '') setRefund(String(ret.requestedValue)); }, [ret]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn) => {
    setBusy(true); setActionError('');
    try { await fn(); await reload(); onChanged(); } catch (e) { setActionError(errMsg(e)); } finally { setBusy(false); }
  };

  if (error) return <Modal title="Return" onClose={onClose}><ErrorBox message={error} onRetry={reload} /></Modal>;
  if (!ret) return <Modal title="Return" onClose={onClose}><Spinner /></Modal>;

  const st = STAFF_RETURN_STATUS[ret.status];
  const quarantineItems = ret.items.filter((i) => i.quarantine > 0);
  const d = (id) => dec[id] || { restock: '', dispose: '', batchId: '', sealed: false };
  const setD = (id, patch) => setDec((s) => ({ ...s, [id]: { ...d(id), ...patch } }));
  const problem = (it) => {
    const x = d(it.id); const r = Number(x.restock || 0); const q = Number(x.dispose || 0);
    if (r + q > it.quarantine) return `Only ${it.quarantine} in quarantine`;
    const src = it.sourceBatches.find((b) => String(b.batchId) === String(x.batchId)) || it.sourceBatches[0];
    if (r > 0 && !x.sealed) return 'Confirm the units are sealed and undamaged';
    if (r > 0 && !src) return 'No batch record: dispose of these units';
    if (r > 0 && !src.canResell) return `Batch has under ${ret.minShelfLifeDays} days left: dispose`;
    return '';
  };
  const picked = quarantineItems.filter((it) => Number(d(it.id).restock || 0) + Number(d(it.id).dispose || 0) > 0);
  const canApply = picked.length > 0 && picked.every((it) => !problem(it));

  return (
    <Modal title={`Return ${ret.returnNo}`} subtitle={`${ret.pharmacyName} · order ${ret.orderNo}`} onClose={onClose} width="max-w-[900px]">
      <div className="flex flex-wrap items-center gap-2"><Badge tone={st.tone}>{st.label}</Badge>
        {ret.outsideWindow && <Badge tone="black">Outside the {ret.windowDays}-day window ({ret.daysAfterDelivery} days after delivery)</Badge>}
        {ret.reasonType === 'damaged' && <Badge tone="blue">Damaged goods: accepted any time</Badge>}
      </div>

      <dl className="mt-4 grid gap-x-8 sm:grid-cols-2">
        <div><Row k="Reason">{RETURN_REASON[ret.reasonType]}</Row><Row k="Requested">{dt(ret.createdAt)}</Row><Row k="Order delivered">{ret.deliveredAt ? `${fmtDate(ret.deliveredAt)} (${ret.daysAfterDelivery} days before the request)` : '—'}</Row></div>
        <div><Row k="Requested value">{peso(ret.requestedValue, 2)}</Row><Row k="Refund approved">{ret.status === 'requested' ? '—' : peso(ret.refundAmount, 2)}</Row><Row k="Goods back">{ret.status === 'requested' ? '—' : ret.collectGoods ? 'Yes' : 'No (refund only)'}</Row></div>
      </dl>

      <Section title="What the pharmacy says"><p className="whitespace-pre-wrap rounded-lg border border-line bg-row p-3 text-[13px]">{ret.details}</p></Section>
      <Section title="Photos"><Photos ret={ret} /></Section>

      <Section title="Products">
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[620px] text-left text-[13px]">
            <thead><tr className="border-b border-line bg-row text-[11px] uppercase tracking-[0.08em] text-mut">
              {['Product', 'Qty', 'Unit price', 'Value', ...(['received', 'completed'].includes(ret.status) ? ['Received', 'Restocked', 'Disposed', 'Quarantine'] : [])].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}
            </tr></thead>
            <tbody>
              {ret.items.map((it) => (
                <tr key={it.id} className="border-b border-dashed border-line last:border-0">
                  <td className="px-4 py-2.5"><p className="font-medium">{it.name}</p><p className="text-xs text-mut">{it.sku} · {it.packSize}</p></td>
                  <td className="px-4 py-2.5">{num(it.quantity)}</td><td className="px-4 py-2.5">{peso(it.unitPrice, 2)}</td><td className="px-4 py-2.5">{peso(it.quantity * it.unitPrice, 2)}</td>
                  {(['received', 'completed'].includes(ret.status)) && <><td className="px-4 py-2.5">{num(it.qtyReceived)}</td><td className="px-4 py-2.5">{num(it.qtyRestocked)}</td><td className="px-4 py-2.5">{num(it.qtyDisposed)}</td><td className="px-4 py-2.5 font-medium">{num(it.quarantine)}</td></>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {ret.decisionNote && <Section title={ret.status === 'rejected' ? 'Why it was rejected' : 'Reviewer note'}><p className="text-[13px]">{ret.decisionNote}</p></Section>}
      {actionError && <div className="mt-4"><Notice tone="red">{actionError}</Notice></div>}

      {/* ---- 1. decide ---- */}
      {ret.status === 'requested' && (
        <Section title="Your decision">
          <div className="grid gap-3.5 rounded-xl border border-line p-4">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="Refund amount (₱)" hint={`Up to ${peso(ret.requestedValue, 2)}. Lower it to refund only part.`}><Input type="number" min="0" step="0.01" max={ret.requestedValue} value={refund} onChange={(e) => setRefund(e.target.value)} /></Field>
              <Field label="Note (optional, shown to the pharmacy)"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </div>
            <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={collect} onChange={(e) => setCollect(e.target.checked)} /> We need the goods back (they go to quarantine first). Untick for a refund only.</label>
            <p className="text-xs text-mut">If the invoice is still unpaid, it is reduced. If it was already paid, the refund is paid out and shows in Finance → Payments as an outgoing payment.</p>
            {rejecting ? (
              <div className="grid gap-2"><Field label="Reason for rejecting (the pharmacy will see this)"><Input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus /></Field>
                <div className="flex gap-2"><Button variant="danger" disabled={busy || !reason.trim()} onClick={() => run(() => rejectReturn(ret.id, reason))}>Confirm rejection</Button><Button variant="ghost" onClick={() => setRejecting(false)}>Back</Button></div></div>
            ) : (
              <div className="flex gap-2"><Button variant="primary" disabled={busy} onClick={() => run(() => approveReturn(ret.id, { refundAmount: Number(refund), collectGoods: collect, note }))}>{busy ? 'Saving…' : 'Approve and refund'}</Button><Button variant="danger" onClick={() => setRejecting(true)}>Reject</Button></div>
            )}
          </div>
        </Section>
      )}

      {/* ---- 2. goods arrive ---- */}
      {ret.status === 'approved' && (
        <Section title="Goods received?">
          <div className="grid gap-3 rounded-xl border border-line p-4">
            <p className="text-[13px] text-mut">Count what actually arrived. It goes to <b>quarantine</b>, not back on sale, until you decide below.</p>
            {ret.items.map((it) => (
              <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 text-[13px]"><span className="font-medium">{it.name} <span className="font-normal text-mut">(expected {it.quantity})</span></span>
                <Input type="number" min="0" max={it.quantity} className="w-24" aria-label={`Received quantity of ${it.name}`} value={got[it.id] ?? it.quantity} onChange={(e) => setGot((s) => ({ ...s, [it.id]: e.target.value }))} /></div>
            ))}
            <div><Button variant="primary" disabled={busy} onClick={() => run(() => receiveReturn(ret.id, ret.items.map((it) => ({ returnItemId: it.id, qtyReceived: Number(got[it.id] ?? it.quantity) }))))}>Mark received → quarantine</Button></div>
          </div>
        </Section>
      )}

      {/* ---- 3. quarantine: restock or dispose ---- */}
      {ret.status === 'received' && (
        <Section title={`In quarantine: ${quarantineItems.reduce((s, i) => s + i.quarantine, 0)} unit(s)`}>
          <div className="grid gap-4 rounded-xl border border-line p-4">
            <p className="text-[13px] text-mut">Units can go back on sale as a <b>return batch</b> only if they are <b>sealed and undamaged</b> and the original batch still has at least <b>{ret.minShelfLifeDays} days</b> of shelf life. Everything else should be disposed of.</p>
            {quarantineItems.map((it) => {
              const x = d(it.id); const p = problem(it);
              return (
                <div key={it.id} className="grid gap-2.5 border-b border-dashed border-line pb-4 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{it.name} <span className="font-normal text-mut">· {it.quarantine} in quarantine</span></p>
                    <div className="flex gap-1.5"><Button size="sm" onClick={() => setD(it.id, { restock: String(it.quarantine), dispose: '' })}>Restock all</Button><Button size="sm" onClick={() => setD(it.id, { dispose: String(it.quarantine), restock: '' })}>Dispose all</Button></div></div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Put back on sale"><Input type="number" min="0" max={it.quarantine} value={x.restock} onChange={(e) => setD(it.id, { restock: e.target.value })} /></Field>
                    <Field label="Dispose"><Input type="number" min="0" max={it.quarantine} value={x.dispose} onChange={(e) => setD(it.id, { dispose: e.target.value })} /></Field>
                    <Field label="Source batch (keeps its expiry)"><Select value={x.batchId} onChange={(e) => setD(it.id, { batchId: e.target.value })} options={it.sourceBatches.length ? it.sourceBatches.map((b) => ({ value: b.batchId, label: `${b.batchNumber} · exp ${fmtDate(b.expiryDate)} · ${b.daysLeft}d${b.canResell ? '' : ' ✕'}` })) : [{ value: '', label: 'No batch record' }]} /></Field>
                  </div>
                  {Number(x.restock || 0) > 0 && <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={x.sealed} onChange={(e) => setD(it.id, { sealed: e.target.checked })} /> I checked: these units are sealed and undamaged</label>}
                  {p && Number(x.restock || 0) + Number(x.dispose || 0) > 0 && <p className="text-xs text-bad">{p}</p>}
                </div>
              );
            })}
            <div><Button variant="primary" disabled={busy || !canApply} onClick={() => run(async () => { await resolveReturn(ret.id, picked.map((it) => { const x = d(it.id); return { returnItemId: it.id, restock: Number(x.restock || 0), dispose: Number(x.dispose || 0), batchId: x.batchId || undefined, sealedAndUndamaged: !!x.sealed }; })); setDec({}); })}>{busy ? 'Saving…' : 'Apply decisions'}</Button></div>
          </div>
        </Section>
      )}
      {ret.status === 'completed' && <div className="mt-6"><Notice tone="green">This return is complete{ret.completedAt ? ` (${dt(ret.completedAt)})` : ''}.</Notice></div>}
    </Modal>
  );
}
