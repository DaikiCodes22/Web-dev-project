export default function Segmented({ value, onChange, options, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex gap-0.5 rounded-lg border border-line bg-row p-[3px]">
      {options.map((o) => (
        <button
          key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1 text-[13px] transition-colors ${value === o.value ? 'border border-line bg-white font-medium text-ink' : 'border border-transparent text-mut hover:text-ink'}`}
        >{o.label}</button>
      ))}
    </div>
  );
}
