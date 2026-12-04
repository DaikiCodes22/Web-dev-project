import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, ImageUp, Loader2, LogIn, UserPlus } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell.jsx';
import RegistrationSuccessModal from '../components/auth/RegistrationSuccessModal.jsx';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import { Notice } from '../components/ui/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../services/api.js';

const blank = {
  pharmacyName: '',
  storeType: 'independent',
  tin: '',
  streetAddress: '',
  city: '',
  postalCode: '',
  licenseType: 'LTO',
  licenseNumber: '',
  licenseExpiry: '',
  fullName: '',
  phone: '',
  email: '',
  password: '',
};

const FIELD_INPUT =
  'h-11 w-full rounded-full border border-[#DCE4F0] bg-[#F8FAFF] px-4 text-sm text-ink placeholder:text-[#7C8AA6] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2563EB]/15';

function FormField({ label, hint, className = '', children }) {
  return (
    <label className={`grid content-start gap-1.5 text-xs font-medium text-mut ${className}`}>
      <span className="px-1">{label}</span>
      {children}
      {hint && <span className="px-1 text-[11px] font-normal text-[#7C8AA6]">{hint}</span>}
    </label>
  );
}

export default function Register() {
  const { user, register, isStaff } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState(blank);
  const [licenseFile, setLicenseFile] = useState(null);
  const [licensePreview, setLicensePreview] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [created, setCreated] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!licenseFile) { setLicensePreview(''); return undefined; }
    const url = URL.createObjectURL(licenseFile);
    setLicensePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [licenseFile]);

  const goToLogin = () => {
    navigate('/login', { replace: true });
  };

  if (user) return <Navigate to={isStaff ? '/admin' : '/store'} replace />;

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (f.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!acceptedTerms) {
      setError('You must accept the Terms & Conditions before creating an account.');
      return;
    }
    if (!licenseFile) {
      setError('Upload a picture of your LTO/FDA license to continue.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = new FormData();
      Object.entries({ ...f, email: f.email.trim() }).forEach(([key, value]) => payload.append(key, value));
      payload.append('permit', licenseFile);
      await register(payload);
      setCreated(true);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const leftContent = (
    <div className="relative z-10 flex h-full flex-col justify-between pb-10 text-left">
      <p className="text-xs tracking-wide text-blue-100/75">
        Compliant B2B onboarding — get verified for wholesale pharmacy supply.
      </p>

      <div className="my-auto py-8">
        <h2 className="font-cond text-[40px] font-semibold leading-[1.06] tracking-tight text-white xl:text-[46px]">
          Partner with
          <br />
          APD{' '}
          <span className="inline-block bg-gradient-to-r from-[#7DD3FC] to-[#E0F2FE] bg-clip-text pr-2 font-medium italic text-transparent">
            Wholesale
          </span>
        </h2>
        <p className="mt-4 max-w-[300px] text-[13px] leading-relaxed text-blue-100/80">
          Create your pharmacy account in minutes and gain access to verified pharmaceutical stock and wholesale pricing.
        </p>
      </div>

      <p className="text-xs text-blue-200/70">LTO &amp; FDA compliance required for order fulfillment.</p>
    </div>
  );

  return (
    <>
      <AuthShell
        maxWidth="max-w-[1140px]"
        split="narrow"
        leftPadding="px-10 pt-9 pb-0"
        rightPadding="p-6 sm:p-8 lg:p-10"
        leftContent={leftContent}
        topAction={
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-mut transition-colors hover:bg-[#EFF5FF] hover:text-[#1D4ED8]"
          >
            <LogIn size={15} />
            Sign In
          </Link>
        }
        footerRight={
          <span className="text-mut">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-[#2563EB] transition-colors hover:text-[#1B3A8F]">
              Sign in
            </Link>
          </span>
        }
      >
        <form onSubmit={submit} className="my-6 grid gap-5">
          <div>
            <h1 className="font-cond text-[30px] font-semibold leading-tight tracking-tight text-ink">
              Register your pharmacy
            </h1>
            <p className="mt-2 text-[13px] text-mut">
              We verify your LTO / FDA license before you can place orders. Add a clear picture of your license with your application.
            </p>
          </div>

          {/* Section 1: Pharmacy & Address */}
          <div className="grid gap-3 sm:grid-cols-2">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] sm:col-span-2">
              Pharmacy &amp; Address
            </p>
            <FormField label="Pharmacy name" className="sm:col-span-2">
              <input
                value={f.pharmacyName}
                onChange={set('pharmacyName')}
                placeholder="e.g., St. Luke Care Pharmacy"
                required
                className={FIELD_INPUT}
              />
            </FormField>
            <FormField label="Business type">
              <select value={f.storeType} onChange={set('storeType')} className={FIELD_INPUT}>
                <option value="independent">Independent</option>
                <option value="chain">Chain</option>
                <option value="hospital">Hospital</option>
              </select>
            </FormField>
            <FormField label="TIN">
              <input value={f.tin} onChange={set('tin')} placeholder="Tax Identification Number" required className={FIELD_INPUT} />
            </FormField>
            <FormField label="Street address" className="sm:col-span-2">
              <input
                value={f.streetAddress}
                onChange={set('streetAddress')}
                placeholder="Building, street, barangay"
                required
                className={FIELD_INPUT}
              />
            </FormField>
            <FormField label="City">
              <input value={f.city} onChange={set('city')} placeholder="City / Municipality" required className={FIELD_INPUT} />
            </FormField>
            <FormField label="Postal code">
              <input value={f.postalCode} onChange={set('postalCode')} placeholder="e.g., 1000" required className={FIELD_INPUT} />
            </FormField>
          </div>

          {/* Section 2: License & Owner */}
          <div className="grid gap-3 sm:grid-cols-2">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] sm:col-span-2">
              License &amp; Contact
            </p>
            <FormField label="License type">
              <select value={f.licenseType} onChange={set('licenseType')} className={FIELD_INPUT}>
                <option value="LTO">LTO</option>
                <option value="FDA">FDA</option>
              </select>
            </FormField>
            <FormField label="License number">
              <input value={f.licenseNumber} onChange={set('licenseNumber')} placeholder="Permit / License No." required className={FIELD_INPUT} />
            </FormField>
            <FormField label="License expiry date">
              <input type="date" value={f.licenseExpiry} onChange={set('licenseExpiry')} required className={FIELD_INPUT} />
            </FormField>
            <FormField label="License photo" hint="Required · JPG or PNG · Max 10 MB" className="sm:col-span-2">
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#DCE4F0] bg-[#F8FAFF] p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EFF6FF] text-[#1B3A8F]"><ImageUp size={19} /></span>
                <div className="min-w-0 flex-1">
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    required
                    aria-label="Upload license photo"
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (file && !['image/jpeg', 'image/png'].includes(file.type)) {
                        setLicenseFile(null);
                        setError('License photo must be a JPG or PNG image.');
                        event.target.value = '';
                        return;
                      }
                      if (file && file.size > 10 * 1024 * 1024) {
                        setLicenseFile(null);
                        setError('License photo must be 10 MB or smaller.');
                        event.target.value = '';
                        return;
                      }
                      setLicenseFile(file);
                      setError('');
                    }}
                    className="block w-full text-xs text-mut file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#1B3A8F] hover:file:bg-[#EFF6FF]"
                  />
                  {licenseFile && <p className="mt-1 truncate text-[11px] text-mut">Selected: {licenseFile.name}</p>}
                </div>
              </div>
              {licensePreview && <img src={licensePreview} alt="Preview of uploaded license" className="mt-2 max-h-48 w-full rounded-xl border border-line bg-white object-contain" />}
            </FormField>
            <FormField label="Owner name">
              <input value={f.fullName} onChange={set('fullName')} placeholder="Full name" required className={FIELD_INPUT} />
            </FormField>
            <FormField label="Mobile number">
              <input type="tel" value={f.phone} onChange={set('phone')} placeholder="+63 9XX XXX XXXX" required className={FIELD_INPUT} />
            </FormField>
            <FormField label="Email">
              <input
                type="email"
                value={f.email}
                onChange={set('email')}
                placeholder="pharmacy@example.com"
                autoComplete="username"
                required
                className={FIELD_INPUT}
              />
            </FormField>
            <FormField label="Password" hint="At least 8 characters" className="sm:col-span-2">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  value={f.password}
                  onChange={set('password')}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  required
                  className={`${FIELD_INPUT} pr-12`}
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
            </FormField>
          </div>

          {/* Required Terms & Conditions */}
          <label
            htmlFor="accept-terms"
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 text-xs leading-relaxed transition-colors ${
              acceptedTerms
                ? 'border-[#93C5FD] bg-[#EFF6FF] text-ink'
                : 'border-[#DCE4F0] bg-[#F8FAFF] text-mut hover:border-[#BFDBFE]'
            }`}
          >
            <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
              <input
                id="accept-terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  if (e.target.checked && error) setError('');
                }}
                required
                className="peer sr-only"
              />
              <span className="flex h-5 w-5 items-center justify-center rounded-md border border-[#94A3B8] bg-white transition-all peer-checked:border-[#2563EB] peer-checked:bg-[#2563EB] peer-focus-visible:ring-2 peer-focus-visible:ring-[#2563EB]/40 peer-focus-visible:ring-offset-1">
                <Check size={13} strokeWidth={3} className={`text-white transition-opacity ${acceptedTerms ? 'opacity-100' : 'opacity-0'}`} />
              </span>
            </span>
            <span>
              I have read and accept the{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowTerms(true);
                }}
                className="font-semibold text-[#2563EB] underline underline-offset-2 transition-colors hover:text-[#1B3A8F]"
              >
                Terms &amp; Conditions
              </button>{' '}
              and certify that all pharmacy business and LTO/FDA license details provided are true and valid.
            </span>
          </label>

          {error && <Notice tone="red">{error}</Notice>}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16368A] via-[#2563EB] to-[#3B82F6] px-6 text-sm font-semibold text-white transition-all hover:brightness-105 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            {busy ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
      </AuthShell>

      {created && <RegistrationSuccessModal onContinue={goToLogin} />}

      {showTerms && (
        <Modal
          title="Terms & Conditions"
          subtitle="APD Pharma Wholesale B2B Account Agreement"
          onClose={() => setShowTerms(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setShowTerms(false)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setAcceptedTerms(true);
                  setShowTerms(false);
                  if (error) setError('');
                }}
              >
                Accept &amp; Close
              </Button>
            </>
          }
        >
          <div className="grid gap-4 text-[13px] leading-relaxed text-mut">
            <div>
              <h3 className="font-semibold text-ink">1. Eligibility &amp; Regulatory Compliance</h3>
              <p className="mt-1">
                Accounts are restricted to licensed pharmacies, hospitals, and authorized healthcare institutions. You agree to provide accurate business registration, Tax Identification Number (TIN), and valid LTO or FDA permit credentials.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">2. License Verification &amp; Activation</h3>
              <p className="mt-1">
                Submitted applications undergo compliance verification prior to order placement. APD reserves the right to request supporting permit uploads or suspend purchasing privileges if a license expires or cannot be verified.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">3. Orders, Pricing &amp; Payment</h3>
              <p className="mt-1">
                Wholesale prices, stock allocations, and credit or payment terms apply at the time of order confirmation. Invoices must be settled in accordance with approved account payment terms.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">4. Returns &amp; Product Handling</h3>
              <p className="mt-1">
                Return requests are subject to APD quality review, batch/expiry inspection, and proper storage compliance. Tampered or improperly stored items may be declined.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">5. Account Security &amp; Data Privacy</h3>
              <p className="mt-1">
                You are responsible for safeguarding your login credentials and all activity conducted under your account. Business and contact details are processed solely for wholesale operations, compliance verification, and order fulfillment.
              </p>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
