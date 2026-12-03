'use client';

import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export enum UserRole {
  ADMIN = 'ADMIN',
  COUPLE_ADMIN = 'COUPLE_ADMIN',
  GUEST = 'GUEST',
  VENDOR = 'VENDOR',
}

export interface User {
  id: string;
  /** Contas criadas só com telefone não têm email. */
  email: string | null;
  phone: string | null;
  name: string | null;
  role: UserRole;
  isActive: boolean;
  hasPassword?: boolean;
  hasGoogle?: boolean;
}

interface AuthContextData {
  user: User | null;
  loading: boolean;
  refetchUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setUser(null);
        return;
      }

      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      // O interceptor trata de sessões expiradas
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  /** Termina a sessão: invalida o refresh token no servidor e limpa tudo o que ficou em memória. */
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Mesmo que o servidor falhe, a sessão local termina
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ user, loading, refetchUser: fetchUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
