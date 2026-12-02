'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { signOut as apiSignOut } from '@/features/auth/services/auth-service';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:5000').trim();

export interface AuthUser {
  id: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, any>;
}

type AuthContextType = {
  user: AuthUser | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('handy_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const syncSession = async () => {
      const token =
        typeof window !== 'undefined' ? window.localStorage.getItem('access_token') : null;
      const storedUser = readStoredUser();

      if (!token) {
        if (active) {
          setUser(storedUser);
          setIsLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
        });

        if (!active) return;

        if (res.ok) {
          const me = await res.json();
          setUser(me?.id ? me : storedUser);
        } else if (res.status === 401) {
          setUser(null);
        } else {
          setUser(storedUser);
        }
      } catch {
        if (active) {
          setUser(storedUser);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    syncSession();

    const handleAuthChange = () => {
      syncSession();
    };

    window.addEventListener('handy-auth-change', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      active = false;
      window.removeEventListener('handy-auth-change', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, []);

  const signOut = async () => {
    await apiSignOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
