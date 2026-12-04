export default function Card({ className = '', children, ...props }) {
  return <div className={`min-w-0 rounded-[10px] border border-line bg-white ${className}`} {...props}>{children}</div>;
}

export function CardHeader({ title, subtitle, subtitleTone = 'text-mut', action }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {subtitle && <p className={`mt-0.5 text-[13px] ${subtitleTone}`}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
