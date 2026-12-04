const INPUT = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-mut/70 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15 disabled:bg-row';

export function Field({ label, hint, className = '', children }) {
  return (
    <label className={`grid content-start gap-1 text-[13px] text-mut ${className}`}>
      {label}
      {children}
      {hint && <span className="text-xs text-mut/80">{hint}</span>}
    </label>
  );
}

export const Input = ({ className = '', ...props }) => <input className={`${INPUT} ${className}`} {...props} />;

export const Select = ({ options, className = '', placeholder, ...props }) => (
  <select className={`${INPUT} ${className}`} {...props}>
    {placeholder && <option value="">{placeholder}</option>}
    {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
  </select>
);
