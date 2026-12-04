import { NavLink } from 'react-router-dom';
import { ClipboardList, FileSpreadsheet, FileText, LayoutDashboard, LogOut, Package, PanelLeftClose, PanelLeftOpen, RotateCcw, ScrollText, Store, UserCircle, Users, Wallet } from 'lucide-react';
import Logo from './Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

// `perm` hides an item from roles that can't use it (see backend/src/utils/permissions.js)
const MAIN = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, perm: 'dashboard.view' },
  { to: '/admin/customers', label: 'Pharmacies', icon: Store, perm: 'customers.view' },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList, perm: 'orders.view' },
  { to: '/admin/returns', label: 'Returns', icon: RotateCcw, perm: 'returns.manage' },
  { to: '/admin/inventory', label: 'Inventory & batches', icon: Package, perm: 'inventory.view' },
  { to: '/admin/reports', label: 'Reports & Exports', icon: FileSpreadsheet, perm: 'dashboard.view' },
];
const FINANCE = [
  { to: '/admin/finance/payments', label: 'Payments', icon: Wallet, perm: 'finance.view' },
  { to: '/admin/finance/invoices', label: 'Invoices', icon: FileText, perm: 'finance.view' },
];
const SETTINGS = [
  { to: '/admin/settings/profile', label: 'User Profile', icon: UserCircle },
  { to: '/admin/settings/users', label: 'User Management', icon: Users, perm: 'users.manage' },
  { to: '/admin/settings/logs', label: 'Activity Logs', icon: ScrollText, perm: 'logs.view' },
];

export default function Sidebar({ collapsed, onToggle, onLogout }) {
  const { can } = useAuth();
  const link = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${collapsed ? 'justify-center' : ''} ${isActive ? 'bg-white font-medium text-side' : 'text-white/80 hover:bg-white/10'}`;
  const visible = (list) => list.filter((i) => !i.perm || can(i.perm));
  const items = (list) => visible(list).map(({ to, label, icon: Icon, end }) => (
    <NavLink key={to} to={to} end={end} className={link} title={collapsed ? label : undefined}>
      <Icon size={18} strokeWidth={1.75} className="shrink-0" />
      {!collapsed && label}
    </NavLink>
  ));
  // a group with nothing the user may open is not shown at all
  const group = (text, list) => (visible(list).length === 0 ? null : (
    <>
      {collapsed ? <div className="mx-3 my-3 border-t border-white/10" /> : <p className="px-3 pb-1.5 pt-5 text-[11px] uppercase tracking-[0.08em] text-white/45">{text}</p>}
      <nav className="grid gap-0.5">{items(list)}</nav>
    </>
  ));

  return (
    <aside className={`sticky top-0 flex h-screen shrink-0 flex-col overflow-y-auto bg-side px-3 py-4 transition-[width] duration-200 ${collapsed ? 'w-[68px]' : 'w-60'}`} aria-label="Main navigation">
      <div className="px-1.5 pb-5 pt-1">
        <Logo light showText={!collapsed} />
      </div>
      {!collapsed && <p className="px-3 pb-1.5 text-[11px] uppercase tracking-[0.08em] text-white/45">Main menu</p>}
      <nav className="grid gap-0.5">{items(MAIN)}</nav>
      {group('Finance', FINANCE)}
      {group('Settings', SETTINGS)}
      <div className="mt-auto grid gap-0.5 pt-4">
        <button onClick={onToggle} className={`${link({ isActive: false })} w-full`} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          {!collapsed && 'Collapse menu'}
        </button>
        <button onClick={onLogout} className={`${link({ isActive: false })} w-full`}>
          <LogOut size={18} strokeWidth={1.75} />
          {!collapsed && 'Log out'}
        </button>
      </div>
    </aside>
  );
}
