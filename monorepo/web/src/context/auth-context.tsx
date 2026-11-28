'use client';

import { useRouter } from 'next/navigation';
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { apiClient } from '@/lib/api/api-client';
import {
  LoginCredentials,
  LoginResponse,
  SessionUser,
  UserRole,
} from '@/lib/api/api.types';
import {
  AUTH_UNAUTHORIZED_EVENT,
  SSR_TOKEN_SENTINEL,
} from '@/lib/auth/auth.constants';
import { decodeSessionUserFromToken } from '@/lib/auth/jwt-decoder';
import {
  clearStoredToken,
  getTokenClientSnapshot,
  getTokenServerSnapshot,
  setStoredToken,
  subscribeToTokenStore,
} from '@/lib/auth/token-storage';

export interface AuthContextValue {
  user: SessionUser | null;
  isHydrated: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const snapshot = useSyncExternalStore(
    subscribeToTokenStore,
    getTokenClientSnapshot,
    getTokenServerSnapshot,
  );

  const isHydrated = snapshot !== SSR_TOKEN_SENTINEL;

  const user = useMemo<SessionUser | null>(() => {
    if (!isHydrated || snapshot === null) {
      return null;
    }

    return decodeSessionUserFromToken(snapshot);
  }, [isHydrated, snapshot]);

  useEffect(() => {
    if (!isHydrated || snapshot === null) {
      return;
    }

    if (user === null) {
      clearStoredToken();
    }
  }, [isHydrated, snapshot, user]);

  useEffect(() => {
    const handleUnauthorized = (): void => {
      router.replace('/login');
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [router]);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<void> => {
      const response = await apiClient.post<LoginResponse>(
        '/auth/login',
        credentials,
        { skipAuth: true },
      );

      const decoded = decodeSessionUserFromToken(response.accessToken);
      if (!decoded) {
        throw new Error('El token recibido del servidor no es válido.');
      }

      setStoredToken(response.accessToken);
      router.replace('/products');
    },
    [router],
  );

  const logout = useCallback((): void => {
    clearStoredToken();
    router.replace('/login');
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isHydrated,
      isAuthenticated: user !== null,
      isAdmin: user?.role === UserRole.Admin,
      login,
      logout,
    }),
    [user, isHydrated, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
