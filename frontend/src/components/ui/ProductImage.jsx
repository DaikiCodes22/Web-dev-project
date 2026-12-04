import { useState } from 'react';
import { Pill } from 'lucide-react';

// Stored URLs look like /api/uploads/products/abc.jpg. If the API lives on another origin (VITE_API_URL), prefix it.
const API = import.meta.env.VITE_API_URL || '';
const ORIGIN = /^https?:\/\//.test(API) ? new URL(API).origin : '';
export const imageSrc = (url) => (url ? (/^https?:\/\//.test(url) ? url : ORIGIN + url) : null);

/** Product photo, or a neutral placeholder when there is none (or the file can't load). */
export default function ProductImage({ src, alt = '', size = 40, className = '' }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  if (src && !failed) {
    return <img src={imageSrc(src)} alt={alt} loading="lazy" onError={() => setFailed(true)} style={box} className={`shrink-0 rounded-[10px] border border-line bg-white object-cover ${className}`} />;
  }
  return (
    <span style={box} className={`grid shrink-0 place-items-center rounded-[10px] border border-line bg-row text-mut ${className}`} aria-hidden="true">
      <Pill size={Math.round(size * 0.45)} strokeWidth={1.75} />
    </span>
  );
}
