export default function Logo({ light = false, showText = true }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="36" height="30" viewBox="0 0 36 30" aria-hidden="true">
        <path d="M1 15 8 2h10v26H8z" fill="#F5A01F" />
        <path d="M20 2h8l7 13-7 13h-8z" fill={light ? '#8FA9F5' : '#1B3A8F'} />
        <rect x="14" y="9" width="8" height="12" rx="4" fill="none" stroke="#fff" strokeWidth="1.5" />
      </svg>
      {showText && <span className={`font-cond text-[22px] font-semibold tracking-wide ${light ? 'text-white' : 'text-navy'}`}>APD</span>}
    </div>
  );
}
