/**
 * Global authentication state provider (ADR-015, ADR-018).
 * Hydrates persisted Bearer JWT sessions via GET /api/v1/auth/me on mount
 * and syncs token updates across login, registration, organiser upgrade, and 401 expiry.
 */

import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { getStoredAuthToken, setStoredAuthToken, setUnauthorizedListener } from '@/lib/apiClient';
import type { AuthPayload, OrganiserProfile, SafeUser } from '@/lib/types';
import { fetchMeApi, loginApi, registerApi, type LoginRequest, type RegisterRequest } from './api';
import { AuthContext, type AuthContextValue } from './useAuth';

/** Wraps the application with authentication state and session helpers. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = React.useState<string | null>(() => getStoredAuthToken());
  const [user, setUser] = React.useState<SafeUser | null>(null);
  const [organiserProfile, setOrganiserProfile] = React.useState<OrganiserProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(() => Boolean(getStoredAuthToken()));

  const clearSession = React.useCallback(() => {
    setStoredAuthToken(null);
    setToken(null);
    setUser(null);
    setOrganiserProfile(null);
    queryClient.clear();
  }, [queryClient]);

  const applySession = React.useCallback((payload: AuthPayload) => {
    setStoredAuthToken(payload.token);
    setToken(payload.token);
    setUser(payload.user);
    setOrganiserProfile(payload.organiserProfile);
  }, []);

  const refreshMe = React.useCallback(async () => {
    const activeToken = getStoredAuthToken();
    if (!activeToken) {
      setIsLoading(false);
      return;
    }

    try {
      const me = await fetchMeApi();
      setUser(me.user);
      setOrganiserProfile(me.organiserProfile);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  React.useEffect(() => {
    setUnauthorizedListener(clearSession);
    return () => setUnauthorizedListener(null);
  }, [clearSession]);

  React.useEffect(() => {
    if (token && !user) {
      void refreshMe();
    } else if (!token) {
      setIsLoading(false);
    }
  }, [token, user, refreshMe]);

  const login = React.useCallback(
    async (payload: LoginRequest) => {
      const result = await loginApi(payload);
      applySession(result);
      return result;
    },
    [applySession],
  );

  const register = React.useCallback(
    async (payload: RegisterRequest) => {
      const result = await registerApi(payload);
      applySession(result);
      return result;
    },
    [applySession],
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      organiserProfile,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout: clearSession,
      applySession,
      refreshMe,
    }),
    [
      user,
      organiserProfile,
      token,
      isLoading,
      login,
      register,
      clearSession,
      applySession,
      refreshMe,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
