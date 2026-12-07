import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('sc_access_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await authService.me();
      setUser(data);
    } catch {
      localStorage.removeItem('sc_access_token');
      localStorage.removeItem('sc_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email, password) => {
    const { data } = await authService.login({ email, password });
    localStorage.setItem('sc_access_token', data.access);
    localStorage.setItem('sc_refresh_token', data.refresh);
    await refreshUser();
  };

  const logout = async () => {
    const refresh = localStorage.getItem('sc_refresh_token');
    if (refresh) {
      try {
        await authService.logout(refresh);
      } catch {
        // Always clear client tokens even if server revocation fails
      }
    }
    localStorage.removeItem('sc_access_token');
    localStorage.removeItem('sc_refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
