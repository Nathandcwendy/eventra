/**
 * Centralized Axios HTTP client (ADR-018).
 * Injects Bearer JWTs from localStorage, normalizes backend { error } responses
 * into typed ApiError instances, and notifies AuthContext on 401 expiry.
 */

import axios, { AxiosError } from 'axios';
import { frontendEnv } from './env';
import type { ApiErrorEnvelope } from './types';

export const AUTH_TOKEN_STORAGE_KEY = 'eventra_auth_token';

/**
 * Structured frontend API error preserving HTTP status, backend error code, and field errors.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(message: string, status: number, code: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let unauthorizedListener: (() => void) | null = null;

/** Registers a callback invoked when the API returns 401 for an authenticated request. */
export function setUnauthorizedListener(listener: (() => void) | null): void {
  unauthorizedListener = listener;
}

/** Reads the persisted JWT token safely from localStorage. */
export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Saves or clears the JWT token in localStorage. */
export function setStoredAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
}

/** Shared Axios instance pointing to VITE_API_BASE_URL/api/v1. */
export const apiClient = axios.create({
  baseURL: `${frontendEnv.VITE_API_BASE_URL.replace(/\/$/, '')}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorEnvelope>) => {
    const status = error.response?.status ?? 0;
    const envelope = error.response?.data?.error;

    // Only clear stored session when a request that carried an auth token gets 401.
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization);
    if (status === 401 && hadAuthHeader && unauthorizedListener) {
      unauthorizedListener();
    }

    const message =
      envelope?.message ??
      (status === 0
        ? 'Unable to reach the Eventra API server. Please ensure the backend is running.'
        : error.message || 'Request failed');

    return Promise.reject(
      new ApiError(message, status, envelope?.code ?? 'REQUEST_FAILED', envelope?.details),
    );
  },
);

/** Extracts a user-friendly error message from any thrown error or ApiError. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
