import { useEffect, useState } from 'react';
import { Image, Loader2 } from 'lucide-react';
import { getOrderDeliveryProof } from '../../services/admin.service.js';

export default function DeliveryProofPhoto({ orderId, hasProof = true, compact = false }) {
  const [src, setSrc] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    let objectUrl = '';
    setSrc('');
    setError(false);
    if (!hasProof) return () => { live = false; };
    getOrderDeliveryProof(orderId).then((url) => {
      objectUrl = url;
      if (live) setSrc(url);
      else URL.revokeObjectURL(url);
    }).catch(() => { if (live) setError(true); });
    return () => { live = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [orderId, hasProof]);

  if (!hasProof || error) return <div className="flex items-center gap-2 rounded-lg border border-line bg-row px-3 py-2 text-xs text-mut"><Image size={15} /> {error ? 'Proof image could not be loaded.' : 'No proof of delivery on file.'}</div>;
  if (!src) return <div className="flex items-center gap-2 py-3 text-xs text-mut"><Loader2 size={14} className="animate-spin" /> Loading proof of delivery…</div>;
  return <a href={src} target="_blank" rel="noreferrer" className="block w-fit max-w-full overflow-hidden rounded-xl border border-line bg-row">
    <img src={src} alt="Proof of delivery" className={compact ? 'max-h-44 max-w-full object-contain' : 'max-h-72 max-w-full object-contain'} />
  </a>;
}
