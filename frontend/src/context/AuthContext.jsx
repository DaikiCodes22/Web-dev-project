import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/auth.service.js';
import { TOKEN_KEY } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  const refresh = useCallback(async () => {
    try {
      const data = await authService.me();
      setUser(data.user); setPharmacy(data.pharmacy || null);
    } catch { localStorage.removeItem(TOKEN_KEY); setUser(null); setPharmacy(null); }
  }, []);

  useEffect(() => { if (localStorage.getItem(TOKEN_KEY)) refresh().finally(() => setLoading(false)); }, [refresh]);

  const startSession = async ({ token }) => { localStorage.setItem(TOKEN_KEY, token); await refresh(); };
  const login = async (email, password) => { const data = await authService.login(email, password); await startSession(data); return data.user; };
  const register = async (payload) => authService.register(payload);
  const logout = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('apd_cart'); setUser(null); setPharmacy(null); };

  const value = useMemo(() => ({
    user, pharmacy, loading, login, register, logout, refresh,
    isStaff: !!user && user.role !== 'pharmacy_owner', // admin, manager or staff
    can: (permission) => !!user?.permissions?.includes(permission),
    isOwner: user?.role === 'pharmacy_owner',
  }), [user, pharmacy, loading, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
