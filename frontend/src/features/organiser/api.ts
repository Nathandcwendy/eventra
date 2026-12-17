/**
 * Organiser profile API calls for self-management (including attendee->organiser upgrade)
 * and public organiser pages.
 */

import { apiClient } from '@/lib/apiClient';
import type {
  ApiSuccessResponse,
  AuthPayload,
  OrganiserProfile,
  PublicOrganiser,
} from '@/lib/types';

export interface UpsertOrganiserProfilePayload {
  organisationName: string;
  bio?: string | null;
  websiteUrl?: string | null;
  contactEmail?: string | null;
  logoUrl?: string | null;
}

/** Fetches the authenticated organiser's profile. */
export async function getOwnOrganiserProfileApi(): Promise<OrganiserProfile> {
  const { data } = await apiClient.get<ApiSuccessResponse<OrganiserProfile>>('/organiser-profile');
  return data.data;
}

/** Creates or updates own organiser profile (upgrades attendee to organiser + returns fresh JWT). */
export async function upsertOrganiserProfileApi(
  payload: UpsertOrganiserProfilePayload,
): Promise<AuthPayload> {
  const { data } = await apiClient.put<ApiSuccessResponse<AuthPayload>>(
    '/organiser-profile',
    payload,
  );
  return data.data;
}

/** Fetches public organiser details and published event count. */
export async function getPublicOrganiserApi(organiserId: number): Promise<PublicOrganiser> {
  const { data } = await apiClient.get<ApiSuccessResponse<PublicOrganiser>>(
    `/organisers/${organiserId}`,
  );
  return data.data;
}
