import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowUp, Building2, LogOut, ShieldCheck, ShoppingCart } from 'lucide-react';
import Logo from '../components/common/Logo.jsx';
import { Notice } from '../components/ui/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const BANNER = {
  pending: 'Your account is waiting for license verification. You can browse the catalog, but ordering unlocks once we approve it.',
  frozen: 'Your account is on hold. Please contact APD billing to resume ordering.',
  rejected: 'Your registration was not approved. Contact APD support for details.',
};

export default function StoreLayout() {
  const { user, pharmacy, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const navLink = ({ isActive }) =>
    `relative py-1 text-[13px] font-medium transition-colors ${
      isActive ? 'text-[#1B3A8F]' : 'text-mut hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#193449]">
      {/* Top Deep-Blue Utility Bar */}
      <div className="bg-[#0B1E4B] text-[11px] text-blue-100/85">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck size={13} className="text-[#60A5FA]" />
            <span>LTO &amp; FDA Verified B2B Pharmacy Wholesale Portal</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Building2 size={12} className="text-[#60A5FA]" />
              {pharmacy?.name || user?.fullName}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                pharmacy?.status === 'active'
                  ? 'bg-[#2563EB]/30 text-[#93C5FD]'
                  : 'bg-white/10 text-blue-100'
              }`}
            >
              {pharmacy?.status === 'active' ? 'Verified Account' : 'Awaiting Verification'}
            </span>
          </div>
        </div>
      </div>

      {/* Crisp Minimalist Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#edf0ef] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4 sm:px-8 lg:px-12">
          <Link to="/store" aria-label="APD Storefront Home">
            <Logo />
          </Link>

          <nav className="flex items-center gap-6 sm:gap-8" aria-label="Storefront navigation">
            <NavLink to="/store" end className={navLink}>
              Catalog
            </NavLink>
            <NavLink to="/store/orders" className={navLink}>
              My Orders
            </NavLink>
            <NavLink to="/store/returns" className={navLink}>
              My Returns
            </NavLink>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <NavLink
              to="/store/cart"
              className="relative inline-flex items-center gap-2 rounded-full border border-line bg-[#F8FAFF] px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              aria-label="Cart"
            >
              <ShoppingCart size={16} />
              <span className="hidden sm:inline">Cart</span>
              {count > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[11px] font-semibold text-white">
                  {count}
                </span>
              )}
            </NavLink>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-[13px] font-medium text-mut transition-colors hover:bg-row hover:text-ink"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      {pharmacy && BANNER[pharmacy.status] && (
        <div className="mx-auto w-full max-w-[1200px] px-4 pt-4 sm:px-6">
          <Notice tone="blue">{BANNER[pharmacy.status]}</Notice>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-6">
        <Outlet />
      </main>

      {/* Deep Navy Footer */}
      <footer className="mt-auto bg-[#0E1F4D] text-white">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          <div>
            <Logo light />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-blue-100/75">
              Trusted pharmaceutical distribution for licensed pharmacies, with careful batch control and dependable service.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-200/80">Storefront</h3>
            <ul className="mt-3 grid gap-2 text-xs text-blue-100/80">
              <li><Link to="/store" className="transition-colors hover:text-white">Product Catalog</Link></li>
              <li><Link to="/store/cart" className="transition-colors hover:text-white">Shopping Cart</Link></li>
              <li><Link to="/store/orders" className="transition-colors hover:text-white">My Orders</Link></li>
              <li><Link to="/store/returns" className="transition-colors hover:text-white">My Returns</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-200/80">Standards</h3>
            <ul className="mt-3 grid gap-2 text-xs text-blue-100/80">
              <li>LTO &amp; FDA Verified Supply</li>
              <li>FEFO Batch Dispatch</li>
              <li>Trackable Return Resolution</li>
            </ul>
          </div>

          <div className="flex flex-col items-start justify-between gap-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-200/80">Quick Checkout</h3>
              <p className="mt-2 text-xs text-blue-100/75">Ready to submit your pharmacy replenishment order?</p>
            </div>
            <Link
              to="/store/cart"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Go to Cart {count > 0 ? `(${count})` : ''} →
            </Link>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#08163A]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-blue-200/70 sm:px-8 lg:px-12">
            <span>© {new Date().getFullYear()} APD Pharma Wholesale. All rights reserved.</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 text-blue-200/80 transition-colors hover:text-white"
            >
              Scroll to top <ArrowUp size={13} />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
