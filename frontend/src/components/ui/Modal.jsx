import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, subtitle, onClose, children, footer, width = 'max-w-[680px]' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`flex max-h-[92vh] w-full flex-col rounded-xl bg-white shadow-2xl ${width}`}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <h2 className="font-cond text-xl font-semibold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-mut">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg border border-line p-2 text-mut hover:bg-row"><X size={16} /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}
