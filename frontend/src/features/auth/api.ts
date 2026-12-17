/**
 * Auth feature API calls wrapping /api/v1/auth endpoints via apiClient.
 */

import { apiClient } from '@/lib/apiClient';
import type { ApiSuccessResponse, AuthPayload, OrganiserProfile, SafeUser } from '@/lib/types';

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: 'attendee' | 'organiser';
  organisationName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateMeRequest {
  fullName?: string;
  currentPassword?: string;
  newPassword?: string;
}

/** Registers a new attendee or organiser account. */
export async function registerApi(payload: RegisterRequest): Promise<AuthPayload> {
  const { data } = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/register', payload);
  return data.data;
}

/** Authenticates an existing user and returns { user, organiserProfile, token }. */
export async function loginApi(payload: LoginRequest): Promise<AuthPayload> {
  const { data } = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/login', payload);
  return data.data;
}

/** Loads the authenticated user's profile and organiserProfile from the API. */
export async function fetchMeApi(): Promise<{
  user: SafeUser;
  organiserProfile: OrganiserProfile | null;
}> {
  const { data } =
    await apiClient.get<
      ApiSuccessResponse<{ user: SafeUser; organiserProfile: OrganiserProfile | null }>
    >('/auth/me');
  return data.data;
}

/** Updates the authenticated user's display name and/or password. */
export async function updateMeApi(payload: UpdateMeRequest): Promise<{ user: SafeUser }> {
  const { data } = await apiClient.patch<ApiSuccessResponse<{ user: SafeUser }>>(
    '/auth/me',
    payload,
  );
  return data.data;
}
