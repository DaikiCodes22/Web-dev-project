const VARIANTS = {
  primary: 'bg-navy text-white hover:bg-navy/90 border border-navy',
  secondary: 'bg-white text-ink hover:bg-row border border-line',
  danger: 'bg-white text-bad hover:bg-bad-bg border border-line',
  ghost: 'text-mut hover:bg-row border border-transparent',
};
const SIZES = { sm: 'px-3 py-1.5 text-[13px]', md: 'px-4 py-2 text-sm' };

export default function Button({ variant = 'secondary', size = 'md', pill = false, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${pill ? 'rounded-full' : 'rounded-lg'} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}
