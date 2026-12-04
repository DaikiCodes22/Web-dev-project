import { useEffect, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Field, Input } from '../ui/Field.jsx';
import { Notice } from '../ui/States.jsx';
import { createProduct } from '../../services/admin.service.js';
import { errMsg } from '../../services/api.js';

const blank = { name: '', genericName: '', strength: '', dosageForm: '', packSize: '', category: '', manufacturer: '', unitPrice: '', unitCost: '', reorderPoint: 0, requiresPrescription: false };
export const IMAGE_TYPES = /^image\/(jpeg|png|webp)$/;
export const MAX_IMAGE_MB = 5;

export default function ProductFormModal({ onClose, onSaved }) {
  const [f, setF] = useState(blank);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    if (!file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const chosen = e.target.files[0];
    e.target.value = '';
    if (!chosen) return;
    if (!IMAGE_TYPES.test(chosen.type)) return setError('Use a JPG, PNG or WebP image.');
    if (chosen.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`The image must be under ${MAX_IMAGE_MB} MB.`);
    setError(''); setFile(chosen);
  };

  const save = async () => {
    if (!f.name.trim() || !(Number(f.unitPrice) > 0)) return setError('Enter a product name and a list price above zero.');
    setSaving(true); setError('');
    try {
      // multipart, so the optional photo travels with the product in one request
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append('image', file);
      onSaved(await createProduct(fd));
    } catch (e) { setError(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal title="Add product" subtitle="The SKU is generated automatically (e.g. AMX-500-0012)" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save product'}</Button></>}>
      <div className="mb-4 flex items-center gap-4">
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-line bg-row text-mut">
          {preview ? <img src={preview} alt="Selected product" className="h-full w-full object-cover" /> : <ImagePlus size={26} strokeWidth={1.5} />}
        </div>
        <div className="grid gap-1.5">
          <p className="text-[13px] font-medium">Product photo <span className="font-normal text-mut">(optional)</span></p>
          <p className="text-xs text-mut">JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB. You can add or change it later.</p>
          <div className="flex gap-2">
            <label className="cursor-pointer rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-row">
              {file ? 'Choose another' : 'Choose photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} />
            </label>
            {file && <Button size="sm" variant="ghost" onClick={() => setFile(null)}><X size={14} /> Remove</Button>}
          </div>
        </div>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Product name" className="sm:col-span-2"><Input value={f.name} onChange={set('name')} placeholder="e.g. Amoxicillin 500mg Capsules" autoFocus /></Field>
        <Field label="Generic name"><Input value={f.genericName} onChange={set('genericName')} /></Field>
        <Field label="Category"><Input value={f.category} onChange={set('category')} placeholder="Antibiotic" /></Field>
        <Field label="Strength"><Input value={f.strength} onChange={set('strength')} placeholder="500mg" /></Field>
        <Field label="Dosage form"><Input value={f.dosageForm} onChange={set('dosageForm')} placeholder="Capsule" /></Field>
        <Field label="Pack size"><Input value={f.packSize} onChange={set('packSize')} placeholder="Box of 100" /></Field>
        <Field label="Manufacturer"><Input value={f.manufacturer} onChange={set('manufacturer')} /></Field>
        <Field label="List price per pack (₱)"><Input type="number" min="0" step="0.01" value={f.unitPrice} onChange={set('unitPrice')} /></Field>
        <Field label="Cost per pack (₱, optional)" hint="Only staff can see this."><Input type="number" min="0" step="0.01" value={f.unitCost} onChange={set('unitCost')} /></Field>
        <Field label="Reorder point (units)"><Input type="number" min="0" value={f.reorderPoint} onChange={set('reorderPoint')} /></Field>
        <label className="flex items-center gap-2 self-end pb-2.5 text-[13px] text-ink"><input type="checkbox" checked={f.requiresPrescription} onChange={(e) => setF((s) => ({ ...s, requiresPrescription: e.target.checked }))} /> Prescription-only product</label>
      </div>
      {error && <div className="mt-4"><Notice tone="red">{error}</Notice></div>}
    </Modal>
  );
}
