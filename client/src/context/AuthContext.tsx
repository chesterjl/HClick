// client/src/context/AuthContext.tsx

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LOGOUT_EVENT, TOKEN_KEY, USER_KEY } from '../service/api';
import { authService } from '../service/authService';
import type { AuthResponse, Role, User } from '../service/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  hasRole: (...roles: Role[]) => boolean;
  login: (body: { email: string; password: string }) => Promise<string>;
  changePassword: (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => Promise<string>;
  updateProfile: (body: { name: string; phone?: string }) => Promise<string>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const readStoredUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(readStoredUser);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Axios interceptor fires this when the backend rejects the token (expired, suspended...)
  useEffect(() => {
    window.addEventListener(LOGOUT_EVENT, logout);
    return () => window.removeEventListener(LOGOUT_EVENT, logout);
  }, [logout]);

  const persist = (res: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    return res.message; // backend message, shown in a toast by the caller
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
      login: async (body) => persist(await authService.login(body)),
      changePassword: async (body) => persist(await authService.changePassword(body)),
      updateProfile: async (body) => {
        const res = await authService.updateProfile(body);
        localStorage.setItem(USER_KEY, JSON.stringify(res.data));
        setUser(res.data);
        return res.message;
      },
      logout,
    }),
    [user, token, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};