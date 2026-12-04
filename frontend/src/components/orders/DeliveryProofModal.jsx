import { useEffect, useState } from 'react';
import { ImageUp } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import { Notice } from '../ui/States.jsx';

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function DeliveryProofModal({ order, busy = false, error = '', onClose, onSubmit }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [validation, setValidation] = useState('');

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const chooseFile = (event) => {
    const next = event.target.files?.[0] || null;
    setValidation('');
    if (next && !IMAGE_TYPES.includes(next.type)) { setFile(null); setValidation('Choose a JPG, PNG, or WebP image.'); return; }
    if (next && next.size > MAX_BYTES) { setFile(null); setValidation('The image must be 5 MB or smaller.'); return; }
    setFile(next);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!file) { setValidation('Add a proof of delivery image to continue.'); return; }
    onSubmit(file);
  };

  return (
    <Modal title="Add proof of delivery" subtitle={`Order ${order.orderNo}`} onClose={onClose} width="max-w-[560px]">
      <form onSubmit={submit} className="grid gap-4">
        <p className="text-sm leading-6 text-mut">Upload a photo showing the order was delivered. This image will be available to the pharmacy on its order details page.</p>
        <label className="grid cursor-pointer place-items-center gap-2 rounded-xl border-2 border-dashed border-[#C9D5E8] bg-[#F8FAFF] px-5 py-7 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]">
          <ImageUp size={24} className="text-[#1B3A8F]" />
          <span className="text-sm font-semibold text-ink">{file ? 'Choose a different image' : 'Choose delivery photo'}</span>
          <span className="text-xs text-mut">JPG, PNG, or WebP · Up to 5 MB</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} className="sr-only" />
        </label>
        {preview && <img src={preview} alt="Delivery proof preview" className="max-h-64 w-full rounded-xl border border-line bg-row object-contain" />}
        {validation && <Notice tone="red">{validation}</Notice>}
        {error && <Notice tone="red">{error}</Notice>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Saving…' : 'Confirm delivery'}</Button>
        </div>
      </form>
    </Modal>
  );
}
