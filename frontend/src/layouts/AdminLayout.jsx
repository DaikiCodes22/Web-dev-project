import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../utils/format.js';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const signOut = () => { logout(); navigate('/login'); };

  return (
    <div className="flex min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} onLogout={signOut} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-3 print:hidden">
          <p className="text-[15px] font-medium">Welcome back, {user?.fullName?.split(' ')[0]}</p>
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-navy text-xs font-semibold text-white">{initials(user?.fullName)}</div>
            <div className="hidden leading-tight sm:block">
              <p className="text-[13px] font-semibold">{user?.fullName}</p>
              <p className="text-xs capitalize text-mut">Platform {user?.role}</p>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
