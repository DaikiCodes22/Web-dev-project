import { useEffect, useState } from 'react';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import Card from '../../../components/ui/Card.jsx';
import DataTable from '../../../components/ui/DataTable.jsx';
import ExportCsvButton from '../../../components/ui/ExportCsvButton.jsx';
import { Field, Input, Select } from '../../../components/ui/Field.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Segmented from '../../../components/ui/Segmented.jsx';
import { ErrorBox, Notice } from '../../../components/ui/States.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useAsync, useDebounced } from '../../../hooks/useAsync.js';
import { listFinanceInvoices, recordPayment } from '../../../services/admin.service.js';
import { errMsg } from '../../../services/api.js';
import { TERMS, fmtDate, peso } from '../../../utils/format.js';
import { PAYMENT_METHOD_LABEL, RECORD_METHODS, invoiceTone } from '../../../utils/returns.js';

const LIMIT = 15;
const STATUSES = [{ value: '', label: 'All' }, { value: 'unpaid', label: 'Unpaid' }, { value: 'partial', label: 'Partial' }, { value: 'overdue', label: 'Overdue' }, { value: 'paid', label: 'Paid' }, { value: 'void', label: 'Void' }];

const Stat = ({ label, value, hint, tone = '' }) => (
  <Card className="p-5"><p className="text-[13px] text-mut">{label}</p><p className={`mt-1 font-cond text-[28px] font-semibold leading-none ${tone}`}>{value}</p><p className="mt-1.5 text-xs text-mut">{hint}</p></Card>
);

function RecordPaymentModal({ invoice, onClose, onSaved }) {
  const [amount, setAmount] = useState(String(invoice.balance));
  const [method, setMethod] = useState(invoice.paymentMethod === 'EWALLET' ? 'ewallet' : invoice.paymentMethod === 'COD' ? 'cash' : 'bank_transfer');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const n = Number(amount);
    if (!(n > 0) || n > invoice.balance + 0.001) return setError(`Enter an amount between ₱0.01 and ${peso(invoice.balance, 2)}`);
    setBusy(true); setError('');
    try { await recordPayment(invoice.id, { amount: n, method, reference }); onSaved(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Record payment · ${invoice.invoiceNo}`} subtitle={`${invoice.pharmacyName} · ${invoice.orderNo} · ${TERMS[invoice.paymentMethod]}`} onClose={onClose} width="max-w-[480px]"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Record payment'}</Button></>}>
      <div className="grid gap-3.5">
        <p className="text-[13px] text-mut">Balance due: <b className="text-ink">{peso(invoice.balance, 2)}</b>. Cash on delivery can only be marked as paid after the order is delivered.</p>
        <Field label="Amount received (₱)"><Input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
        <Field label="Method"><Select value={method} onChange={(e) => setMethod(e.target.value)} options={RECORD_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABEL[m] }))} /></Field>
        <Field label="Reference (optional)"><Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transfer or receipt number" /></Field>
        {error && <Notice tone="red">{error}</Notice>}
      </div>
    </Modal>
  );
}

export default function Invoices() {
  const { can } = useAuth();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState(null);
  const [notice, setNotice] = useState('');
  const dq = useDebounced(q);
  useEffect(() => setPage(1), [status, dq]);
  const { data, error, loading, reload } = useAsync(() => listFinanceInvoices({ status, q: dq, page, limit: LIMIT }), [status, dq, page]);
  const s = data?.meta.summary;

  const columns = [
    { header: 'Invoice', render: (i) => <div><span className="font-medium">{i.invoiceNo}</span><p className="text-xs text-mut">{i.orderNo} · {TERMS[i.paymentMethod]}</p></div> },
    { header: 'Pharmacy', render: (i) => i.pharmacyName },
    { header: 'Issued', render: (i) => <span className="text-mut">{fmtDate(i.issueDate)}</span> },
    { header: 'Due', render: (i) => <span className={i.isOverdue ? 'font-medium text-bad' : 'text-mut'}>{fmtDate(i.dueDate)}</span> },
    { header: 'Amount', align: 'right', render: (i) => <div><b className="font-medium">{peso(i.amount, 2)}</b>{i.creditedAmount > 0 && <p className="text-xs text-mut">was {peso(i.originalAmount, 2)} · {peso(i.creditedAmount, 2)} refunded</p>}</div> },
    { header: 'Paid', align: 'right', render: (i) => peso(i.amountPaid, 2) },
    { header: 'Balance', align: 'right', render: (i) => <span className={i.balance > 0 ? 'font-medium' : 'text-mut'}>{peso(i.balance, 2)}</span> },
    { header: 'Status', render: (i) => { const t = invoiceTone(i); return <Badge tone={t.tone}>{t.label}</Badge>; } },
    { header: '', render: (i) => (can('payments.record') && i.balance > 0 && i.status !== 'void' ? <Button size="sm" onClick={() => setPaying(i)}>Record payment</Button> : null) },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">Invoices</h1><p className="mt-1.5 text-[13px] text-mut">One invoice per approved order. Returns reduce the invoice, so the amount shown is what is really owed.</p></div>
        <ExportCsvButton type="invoices" params={{ status, q: dq }} pill />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Receivable" value={peso(s?.receivable, 2)} hint="Unpaid across all invoices" />
        <Stat label="Overdue" value={peso(s?.overdue, 2)} hint={`${s?.overdueCount ?? 0} overdue invoice${s?.overdueCount === 1 ? '' : 's'}`} tone={s?.overdue > 0 ? 'text-bad' : ''} />
        <Stat label="Refunded or credited" value={peso(s?.credited, 2)} hint="Taken off invoices by returns" />
      </div>
      {notice && <Notice tone="green">{notice}</Notice>}
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <Segmented label="Invoice status" value={status} onChange={setStatus} options={STATUSES} />
          <Input className="w-full sm:w-64 lg:w-72" placeholder="Search invoice, order or pharmacy" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search invoices" />
        </div>
        {error && <div className="px-4 pb-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}><DataTable columns={columns} rows={data?.data || []} minWidth={1100} empty="No invoices match these filters." /></div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="invoices" />}
      </Card>
      {paying && <RecordPaymentModal invoice={paying} onClose={() => setPaying(null)} onSaved={() => { setNotice(`Payment recorded for ${paying.invoiceNo}.`); setPaying(null); reload(); }} />}
    </div>
  );
}
