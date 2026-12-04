import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, LogIn, PackageCheck, Pill, ShieldCheck, UserPlus } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell.jsx';
import { Notice } from '../components/ui/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../services/api.js';

const WEEKLY_BARS = [
  { day: 'Mon', pct: 48 },
  { day: 'Tue', pct: 72 },
  { day: 'Wed', pct: 58 },
  { day: 'Thu', pct: 86 },
  { day: 'Fri', pct: 68 },
  { day: 'Sat', pct: 54 },
  { day: 'Sun', pct: 40 },
];

const PILL_INPUT =
  'h-12 w-full rounded-full border border-[#DCE4F0] bg-[#F8FAFF] px-5 text-sm text-ink placeholder:text-[#7C8AA6] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15';

export default function Login() {
  const { user, login, isStaff } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={isStaff ? '/admin' : '/store'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await login(email, password);
      navigate(u.role === 'pharmacy_owner' ? '/store' : '/admin', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const leftContent = (
    <>
      <p className="relative z-10 text-center text-xs tracking-wide text-blue-100/75">
        Wholesale pharmacy ordering made simple for your store.
      </p>

      <div className="relative z-10 my-auto pt-8 text-center">
        <h2 className="font-cond text-[42px] font-semibold leading-[1.06] tracking-tight text-white">
          Manage your
          <br />
          pharmacy supply
          <br />
          with APD
        </h2>
      </div>

      {/* Tilted UI preview card anchored to bottom */}
      <div className="relative z-10 mx-auto mt-4 w-[285px] origin-bottom -rotate-6 translate-y-4 select-none">
        <div className="rounded-t-[30px] border-[5px] border-b-0 border-[#1E3A8A]/90 bg-[#081536] p-2.5 shadow-[0_20px_50px_rgba(3,10,30,0.65)]">
          <div className="mx-auto mb-2.5 h-3.5 w-16 rounded-full bg-[#040B1F]" />

          <div className="rounded-2xl bg-gradient-to-b from-white to-[#EEF4FF] p-3.5 text-ink shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-medium text-mut">
              <span>Weekly Fulfillments</span>
              <Lock size={11} className="text-[#2563EB]" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-cond text-2xl font-semibold tracking-tight text-[#0B1E4B]">1,420</span>
              <span className="text-[10px] font-medium text-[#2563EB]">units</span>
            </div>

            <div className="mt-3 flex h-20 items-end justify-between gap-1.5">
              {WEEKLY_BARS.map((bar) => (
                <div key={bar.day} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-14 w-full items-end rounded-md bg-[#E1ECFF] p-0.5">
                    <div
                      className="w-full rounded-sm bg-gradient-to-t from-[#1D4ED8] to-[#38BDF8]"
                      style={{ height: `${bar.pct}%` }}
                    />
                  </div>
                  <span className="text-[8px] font-medium text-mut">{bar.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2.5 rounded-2xl bg-[#0C2154] p-3 text-white">
            <div className="mb-2 flex items-center justify-between text-[10px] text-blue-200/80">
              <span>Supply Categories</span>
              <span className="text-blue-300">LTO Verified</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#132E6E] p-2">
                <Pill size={14} className="mx-auto text-[#60A5FA]" />
                <p className="mt-1 text-[9px] font-medium text-blue-100">Rx Meds</p>
              </div>
              <div className="rounded-xl bg-[#132E6E] p-2">
                <PackageCheck size={14} className="mx-auto text-[#38BDF8]" />
                <p className="mt-1 text-[9px] font-medium text-blue-100">OTC Care</p>
              </div>
              <div className="rounded-xl bg-[#132E6E] p-2">
                <ShieldCheck size={14} className="mx-auto text-[#93C5FD]" />
                <p className="mt-1 text-[9px] font-medium text-blue-100">Vaccines</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <AuthShell
      leftContent={leftContent}
      topAction={
        <Link
          to="/register"
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-mut transition-colors hover:bg-[#EFF5FF] hover:text-[#1D4ED8]"
        >
          <UserPlus size={15} />
          Sign Up
        </Link>
      }
      footerRight={
        <Link to="/register" className="font-medium text-mut transition-colors hover:text-[#2563EB]">
          Register pharmacy
        </Link>
      }
    >
      <form onSubmit={submit} className="mx-auto my-12 grid w-full max-w-[340px] gap-4">
        <div className="mb-3">
          <h1 className="font-cond text-[32px] font-semibold leading-tight tracking-tight text-ink">Sign In</h1>
          <p className="mt-2.5 text-[13px] text-mut">Sign in to your account</p>
        </div>

        <div>
          <label htmlFor="login-email" className="sr-only">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
            autoFocus
            className={PILL_INPUT}
          />
        </div>

        <div className="relative">
          <label htmlFor="login-password" className="sr-only">
            Password
          </label>
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            className={`${PILL_INPUT} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#7C8AA6] transition-colors hover:text-[#2563EB]"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => setShowHelp((prev) => !prev)}
            className="text-xs font-medium text-[#2563EB] transition-colors hover:text-[#1B3A8F]"
          >
            Forgot password?
          </button>
        </div>

        {showHelp && (
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs leading-relaxed text-[#1E3A8A]">
            Please contact your APD administrator or wholesale account manager to reset your password.
          </div>
        )}

        {error && <Notice tone="red">{error}</Notice>}

        <button
          type="submit"
          disabled={busy}
          className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16368A] via-[#2563EB] to-[#3B82F6] px-6 text-sm font-semibold text-white transition-all hover:brightness-105 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
          {busy ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
    </AuthShell>
  );
}
