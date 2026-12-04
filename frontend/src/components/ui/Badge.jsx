const TONES = {
  green: 'bg-ok-bg text-ok',
  blue: 'bg-[#DBEAFE] text-[#1E40AF]',
  sky: 'bg-[#E0F2FE] text-[#0369A1]',
  red: 'bg-bad-bg text-bad',
  black: 'bg-[#0F1B33] text-white',
  neutral: 'bg-row text-mut',
};

export default function Badge({ tone = 'neutral', children, className = '' }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-[5px] px-2 py-0.5 text-xs font-medium ${TONES[tone] || TONES.neutral} ${className}`}>{children}</span>;
}
