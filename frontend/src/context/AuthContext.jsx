import React, { createContext, useContext, useState, useCallback } from 'react';
import { authAPI, timeTrackingAPI } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    } catch { return null; }
  });

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login(email, password);
    localStorage.setItem('token', data.access_token);
    const u = { id: data.user_id, name: data.name, role: data.role };
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
    // Record login time
    try { await timeTrackingAPI.recordLogin(); } catch {}
    return u;
  }, []);

  const logout = useCallback(async () => {
    // Record logout time before clearing auth
    try { await timeTrackingAPI.recordLogout(); } catch {}
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const isAdmin = user?.role === 'admin';
  const isInstructor = user?.role === 'instructor';

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin, isInstructor }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
