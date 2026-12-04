import { ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo.jsx';

const LAYOUT_WIDTHS = {
  half: {
    left: 'lg:w-[calc(50%+1.75rem)] lg:-mr-7',
    right: 'lg:w-1/2',
  },
  narrow: {
    left: 'lg:w-[calc(38%+1.75rem)] lg:-mr-7',
    right: 'lg:w-[62%]',
  },
};

export default function AuthShell({
  maxWidth = 'max-w-[1040px]',
  split = 'half',
  leftPadding = 'px-10 pb-0 pt-9',
  rightPadding = 'p-7 sm:p-10 lg:p-12',
  leftContent,
  topAction,
  footerRight,
  children,
}) {
  const widths = LAYOUT_WIDTHS[split] || LAYOUT_WIDTHS.half;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#DCE8FF] via-[#EFF5FF] to-[#C8DCFF] p-4 sm:p-6 lg:p-10">
      {/* Soft ambient blue backdrop orbs */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#3B82F6]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#1D4ED8]/20 blur-3xl" />

      <div
        className={`relative flex w-full ${maxWidth} flex-col overflow-hidden rounded-[28px] shadow-[0_28px_70px_-15px_rgba(10,30,85,0.4)] lg:min-h-[640px] lg:flex-row`}
      >
        {/* Left Showcase Panel — extends 28px under the white panel's curved edge so the curve reveals the same blue gradient */}
        <div
          className={`relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#07163B] via-[#0F2D75] to-[#1D4ED8] text-white lg:flex ${widths.left} ${leftPadding}`}
        >
          {/* Concentric orbital rings */}
          <div className="pointer-events-none absolute left-[calc(50%-0.875rem)] top-[35%] h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-200/10" />
          <div className="pointer-events-none absolute left-[calc(50%-0.875rem)] top-[35%] h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-200/[0.06]" />
          <div className="pointer-events-none absolute bottom-10 left-[calc(50%-0.875rem)] h-56 w-56 -translate-x-1/2 rounded-full bg-[#38BDF8]/20 blur-3xl" />

          <div className="relative z-10 flex h-full flex-col justify-between lg:pr-7">{leftContent}</div>

          <div
            className="pointer-events-none absolute bottom-5 right-12 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-blue-300/30 bg-blue-950/50 text-blue-200"
            aria-hidden="true"
          >
            <ShieldCheck size={15} />
          </div>
        </div>

        {/* Right Form Panel */}
        <div
          className={`relative z-10 flex w-full flex-col justify-between bg-white lg:rounded-l-[28px] ${widths.right} ${rightPadding}`}
        >
          <div className="flex items-center justify-between">
            <Logo />
            {topAction}
          </div>

          {children}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7C8AA6]">
            <span>© {new Date().getFullYear()} APD INC.</span>
            {footerRight}
          </div>
        </div>
      </div>
    </div>
  );
}
