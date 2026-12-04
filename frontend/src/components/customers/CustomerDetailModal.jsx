import { useState } from 'react';
import { FileText, TriangleAlert } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Input } from '../ui/Field.jsx';
import { Notice } from '../ui/States.jsx';
import { openPermit, setCustomerStatus, uploadPermit } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';
import { CUSTOMER_STATUS, TERMS, fmtDate, peso } from '../../utils/format.js';

const Row = ({ k, children }) => (<div className="grid grid-cols-[140px_1fr] gap-3 border-b border-dashed border-line py-2.5 last:border-0"><dt className="text-mut">{k}</dt><dd>{children}</dd></div>);

export default function CustomerDetailModal({ customer: c, onClose, onChanged, onEdit }) {
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const s = CUSTOMER_STATUS[c.status];

  const run = async (fn) => { setBusy(true); setError(''); try { onChanged(await fn()); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); } };
  const act = (action, extra = {}) => run(() => setCustomerStatus(c.id, { action, ...extra }));

  return (
    <Modal
      title={c.name} subtitle={`${c.storeType} · ${c.city}`} onClose={onClose}
      footer={<>
        <Button onClick={() => onEdit(c)}>Edit details</Button>
        <div className="flex gap-2">
          {c.status === 'pending' && !rejecting && <><Button variant="danger" onClick={() => setRejecting(true)}>Reject</Button><Button variant="primary" disabled={busy || !c.hasDocument} onClick={() => act('verify')} title={c.hasDocument ? '' : 'Upload the permit first'}>Verify account</Button></>}
          {c.status === 'pending' && rejecting && <Button variant="danger" disabled={busy || !reason.trim()} onClick={() => act('reject', { reason })}>Confirm rejection</Button>}
          {c.status === 'active' && <Button variant="danger" disabled={busy} onClick={() => act('freeze')}>Freeze account</Button>}
          {c.status === 'frozen' && <Button variant="primary" disabled={busy} onClick={() => act('unfreeze')}>Unfreeze account</Button>}
        </div>
      </>}
    >
      <dl className="text-sm">
        <Row k="Status"><Badge tone={s.tone}>{s.label}</Badge>{c.rejectionReason && <span className="ml-2 text-mut">{c.rejectionReason}</span>}</Row>
        <Row k="Owner">{c.contactName}<p className="text-xs text-mut">{c.contactEmail} · {c.contactPhone}</p></Row>
        <Row k="Address">{c.streetAddress}, {c.city} {c.postalCode}</Row>
        <Row k="TIN">{c.tin}</Row>
        <Row k="License">
          {c.licenseType} {c.licenseNumber}
          <p className={`flex items-center gap-1 text-xs ${c.licenseDaysLeft < 0 ? 'text-bad' : c.licenseDaysLeft <= 30 ? 'font-medium text-ink' : 'text-mut'}`}>
            {c.licenseDaysLeft <= 30 && <TriangleAlert size={12} />}{c.licenseDaysLeft < 0 ? 'Expired ' : 'Expires '}{fmtDate(c.licenseExpiry)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {c.hasDocument && <Button size="sm" onClick={() => openPermit(c.id).catch((e) => setError(errMsg(e)))}><FileText size={14} /> View permit</Button>}
            <label className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-row">
              {c.hasDocument ? 'Replace file' : 'Upload permit'}
              <input type="file" className="sr-only" accept="application/pdf,image/jpeg,image/png" onChange={(e) => e.target.files[0] && run(() => uploadPermit(c.id, e.target.files[0]))} />
            </label>
            {!c.hasDocument && <span className="text-xs font-medium text-navy">Required before verification</span>}
          </div>
        </Row>
        <Row k="Unpaid balance">{peso(c.currentBalance)}</Row>
      </dl>
      {rejecting && <div className="mt-4 grid gap-1.5"><label className="text-[13px] text-mut" htmlFor="reason">Reason for rejecting (shown to the pharmacy)</label><Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. LTO number could not be verified" autoFocus /></div>}
      {error && <div className="mt-4"><Notice tone="red">{error}</Notice></div>}
    </Modal>
  );
}