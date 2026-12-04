import { AlertCircle, Loader2 } from 'lucide-react';

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-mut"><Loader2 className="animate-spin" size={18} /> {label}</div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="flex items-center gap-3 rounded-lg border border-bad/20 bg-bad-bg px-4 py-3 text-bad" role="alert">
    <AlertCircle size={18} className="shrink-0" />
    <span className="flex-1">{message}</span>
    {onRetry && <button onClick={onRetry} className="font-medium underline">Retry</button>}
  </div>
);

export const Notice = ({ tone = 'blue', children }) => {
  const t = { blue: 'border border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A]', red: 'bg-bad-bg text-bad', green: 'bg-ok-bg text-ok', black: 'bg-[#0F1B33] text-white' }[tone];
  return <div className={`rounded-lg px-4 py-3 text-sm ${t}`} role="status">{children}</div>;
};
