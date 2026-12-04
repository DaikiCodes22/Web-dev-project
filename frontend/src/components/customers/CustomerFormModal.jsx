import { useState } from 'react';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Field, Input, Select } from '../ui/Field.jsx';
import { Notice } from '../ui/States.jsx';
import { createCustomer, updateCustomer, uploadPermit } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';

const STEPS = ['Business', 'Location & contact', 'Compliance'];
const REQUIRED = [
  ['name', 'tin'],
  ['streetAddress', 'city', 'postalCode', 'contactName', 'contactPhone', 'contactEmail'],
  ['licenseNumber', 'licenseExpiry'],
];
const LABELS = { name: 'Store name', tin: 'TIN', streetAddress: 'Street address', city: 'City', postalCode: 'Postal code', contactName: 'Owner name', contactPhone: 'Contact number', contactEmail: 'Email', licenseNumber: 'License number', licenseExpiry: 'License expiry date' };
const FIELDS = ['name', 'storeType', 'tin', 'streetAddress', 'city', 'postalCode', 'contactName', 'contactPhone', 'contactEmail', 'licenseType', 'licenseNumber', 'licenseExpiry'];

const blank = { name: '', storeType: 'independent', tin: '', streetAddress: '', city: '', postalCode: '', contactName: '', contactPhone: '', contactEmail: '', licenseType: 'LTO', licenseNumber: '', licenseExpiry: '' };

export default function CustomerFormModal({ customer, onClose, onSaved }) {
  const editing = !!customer;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => (editing ? Object.fromEntries(FIELDS.map((f) => [f, customer[f] ?? blank[f]])) : blank));
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const missing = REQUIRED[step].filter((k) => !String(form[k]).trim());
    if (missing.length) return `Please fill in: ${missing.map((k) => LABELS[k]).join(', ')}`;
    if (step === 1 && !/^\S+@\S+\.\S+$/.test(form.contactEmail)) return 'Enter a valid email address';
    if (step === 2 && !editing && new Date(form.licenseExpiry) <= new Date()) return 'The license expiry date must be in the future';
    return '';
  };

  const next = () => { const v = validate(); setError(v); if (!v) setStep((s) => s + 1); };

  const save = async () => {
    const v = validate(); setError(v); if (v) return;
    setSaving(true);
    try {
      let saved;
      if (editing) {
        saved = await updateCustomer(customer.id, form);
        if (file) saved = await uploadPermit(customer.id, file);
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, val]) => fd.append(k, val));
        if (file) fd.append('permit', file);
        saved = await createCustomer(fd);
      }
      onSaved(saved);
    } catch (e) { setError(errMsg(e)); } finally { setSaving(false); }
  };

  const last = step === STEPS.length - 1;
  return (
    <Modal
      title={editing ? 'Edit pharmacy' : 'Add pharmacy customer'} subtitle={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`} onClose={onClose}
      footer={<>
        {step > 0 ? <Button onClick={() => { setError(''); setStep(step - 1); }}>Back</Button> : <span />}
        <Button variant="primary" disabled={saving} onClick={last ? save : next}>{last ? (saving ? 'Saving…' : editing ? 'Save changes' : 'Save pharmacy') : 'Continue'}</Button>
      </>}
    >
      <ol className="mb-5 flex gap-1.5">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1"><div className={`h-1 rounded-full ${i < step ? 'bg-navy' : i === step ? 'bg-amber' : 'bg-line'}`} /><p className={`mt-1.5 text-xs ${i === step ? 'font-medium text-ink' : 'text-mut'}`}>{i + 1}. {s}</p></li>
        ))}
      </ol>
      <div className="grid gap-3.5 sm:grid-cols-2">
        {step === 0 && <>
          <Field label="Store name" className="sm:col-span-2"><Input value={form.name} onChange={set('name')} placeholder="e.g. Mercury Care Pharmacy" autoFocus /></Field>
          <Field label="Business type"><Select value={form.storeType} onChange={set('storeType')} options={[{ value: 'independent', label: 'Independent' }, { value: 'chain', label: 'Chain' }, { value: 'hospital', label: 'Hospital' }]} /></Field>
          <Field label="Tax identification number (TIN)"><Input value={form.tin} onChange={set('tin')} placeholder="000-000-000-000" /></Field>
        </>}
        {step === 1 && <>
          <Field label="Delivery street address" className="sm:col-span-2"><Input value={form.streetAddress} onChange={set('streetAddress')} /></Field>
          <Field label="City"><Input value={form.city} onChange={set('city')} /></Field>
          <Field label="Postal code"><Input value={form.postalCode} onChange={set('postalCode')} /></Field>
          <Field label="Owner name"><Input value={form.contactName} onChange={set('contactName')} /></Field>
          <Field label="Contact number"><Input value={form.contactPhone} onChange={set('contactPhone')} placeholder="09XX XXX XXXX" /></Field>
          <Field label="Email" className="sm:col-span-2"><Input type="email" value={form.contactEmail} onChange={set('contactEmail')} /></Field>
        </>}
        {step === 2 && <>
          <label className="grid cursor-pointer place-items-center gap-1 rounded-[10px] border-2 border-dashed border-line bg-row px-4 py-6 text-center text-mut hover:border-navy/40 sm:col-span-2">
            <input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={(e) => setFile(e.target.files[0] || null)} />
            <span className="text-sm font-medium text-ink">{file ? file.name : editing && customer.hasDocument ? 'Permit on file. Drop a new file to replace it' : 'Drop the FDA / LTO permit here, or browse files'}</span>
            <span className="text-xs">PDF, JPG or PNG, up to 10 MB</span>
          </label>
          <Field label="Permit type"><Select value={form.licenseType} onChange={set('licenseType')} options={['LTO', 'FDA']} /></Field>
          <Field label="License number"><Input value={form.licenseNumber} onChange={set('licenseNumber')} placeholder="LTO-0000-00" /></Field>
          <Field label="Expiration date"><Input type="date" value={form.licenseExpiry?.slice(0, 10)} onChange={set('licenseExpiry')} /></Field>
        </>}
      </div>
      {error && <div className="mt-4"><Notice tone="red">{error}</Notice></div>}
    </Modal>
  );
}
