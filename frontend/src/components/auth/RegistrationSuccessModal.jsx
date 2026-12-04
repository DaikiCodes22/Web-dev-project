import { Check, LogIn, PartyPopper } from 'lucide-react';

const CONFETTI = [
  { tx: '-88px', ty: '-68px', rot: '-40deg', color: '#2563EB', delay: '0.12s', shape: 'h-3 w-2 rounded-sm' },
  { tx: '-110px', ty: '-16px', rot: '55deg', color: '#38BDF8', delay: '0.16s', shape: 'h-2.5 w-2.5 rounded-full' },
  { tx: '-76px', ty: '50px', rot: '-70deg', color: '#F59E0B', delay: '0.14s', shape: 'h-3 w-2 rounded-sm' },
  { tx: '-34px', ty: '-92px', rot: '25deg', color: '#10B981', delay: '0.18s', shape: 'h-2.5 w-2.5 rounded-full' },
  { tx: '34px', ty: '-94px', rot: '-30deg', color: '#60A5FA', delay: '0.15s', shape: 'h-3 w-2 rounded-sm' },
  { tx: '86px', ty: '-66px', rot: '48deg', color: '#F59E0B', delay: '0.12s', shape: 'h-3 w-2 rounded-sm' },
  { tx: '110px', ty: '-14px', rot: '-50deg', color: '#2563EB', delay: '0.17s', shape: 'h-2.5 w-2.5 rounded-full' },
  { tx: '78px', ty: '52px', rot: '65deg', color: '#10B981', delay: '0.14s', shape: 'h-3 w-2 rounded-sm' },
  { tx: '-52px', ty: '-48px', rot: '80deg', color: '#F43F5E', delay: '0.2s', shape: 'h-2 w-2 rounded-full' },
  { tx: '54px', ty: '-46px', rot: '-75deg', color: '#38BDF8', delay: '0.2s', shape: 'h-2 w-2 rounded-full' },
];

/** Minimal celebration overlay shown after successful account registration. */
export default function RegistrationSuccessModal({ onContinue }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E4B]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reg-success-title"
    >
      <div className="animate-modal-pop relative w-full max-w-[440px] overflow-hidden rounded-[30px] bg-white px-9 py-11 text-center shadow-[0_32px_80px_-15px_rgba(10,30,85,0.45)]">
        {/* Checkmark + Party Popper Animation */}
        <div className="relative mx-auto flex h-28 w-52 items-center justify-center">
          {/* Bursting confetti particles */}
          {CONFETTI.map((c, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={`animate-confetti pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${c.shape}`}
              style={{
                backgroundColor: c.color,
                '--tx': c.tx,
                '--ty': c.ty,
                '--rot': c.rot,
                '--delay': c.delay,
              }}
            />
          ))}

          {/* Left & Right Party Poppers */}
          <PartyPopper
            size={30}
            aria-hidden="true"
            className="animate-popper-left absolute left-2 top-3 text-[#F59E0B]"
          />
          <PartyPopper
            size={30}
            aria-hidden="true"
            className="animate-popper-right absolute right-2 top-3 text-[#2563EB]"
          />

          {/* Pulse ring + Check circle */}
          <span
            aria-hidden="true"
            className="animate-ring-pulse pointer-events-none absolute h-20 w-20 rounded-full bg-emerald-400/35"
          />
          <div className="animate-check-pop relative flex h-20 w-20 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg shadow-emerald-600/25">
            <Check size={38} strokeWidth={2.75} />
          </div>
        </div>

        <h2 id="reg-success-title" className="mt-3 font-cond text-[30px] font-semibold leading-tight text-ink">
          Account Created!
        </h2>
        <p className="mt-2.5 text-sm text-mut">
          Your pharmacy account is ready. Sign in to continue.
        </p>

        <button
          type="button"
          onClick={onContinue}
          autoFocus
          className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16368A] via-[#2563EB] to-[#3B82F6] px-6 text-sm font-semibold text-white transition-all hover:brightness-105 active:scale-[0.99]"
        >
          <LogIn size={16} />
          Return to Sign In
        </button>
      </div>
    </div>
  );
}
