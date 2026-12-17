/**
 * Auth React context definition and consumer hook separated from AuthProvider
 * so Vite React Fast Refresh stays completely clean.
 */

import * as React from 'react';
import type { AuthPayload, OrganiserProfile, SafeUser } from '@/lib/types';
import type { LoginRequest, RegisterRequest } from './api';

export interface AuthContextValue {
  user: SafeUser | null;
  organiserProfile: OrganiserProfile | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginRequest) => Promise<AuthPayload>;
  register: (payload: RegisterRequest) => Promise<AuthPayload>;
  logout: () => void;
  applySession: (payload: AuthPayload) => void;
  refreshMe: () => Promise<void>;
}

export const AuthContext = React.createContext<AuthContextValue | null>(null);

/** Hook returning current authentication state and session actions. */
export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
