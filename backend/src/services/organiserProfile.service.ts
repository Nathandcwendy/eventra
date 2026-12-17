/**
 * Organiser profile service handling own-profile retrieval, upsert with optional
 * attendee -> organiser upgrade, and public organiser views.
 */

import { db } from '../db/connection.js';
import type { OrganiserProfile } from '../db/schema.js';
import { NotFoundError } from '../errors/AppError.js';
import {
  createOrganiserProfile,
  findOrganiserProfileByUserId,
  findPublicOrganiserByUserId,
  updateOrganiserProfileByUserId,
  type PublicOrganiserRecord,
} from '../repositories/organiserProfile.repository.js';
import { findUserById, updateUserById } from '../repositories/user.repository.js';
import { signAuthToken } from '../utils/jwt.js';
import { toSafeUser, type SafeUser } from './auth.service.js';
import type { UpsertOrganiserProfileBody } from '../validators/organiserProfile.validator.js';

/** Fetches the authenticated organiser's profile. */
export async function getOwnOrganiserProfile(userId: number): Promise<OrganiserProfile> {
  const profile = await findOrganiserProfileByUserId(userId);
  if (!profile) {
    throw new NotFoundError('Organiser profile not found');
  }
  return profile;
}

/**
 * Creates or updates the user's organiser profile.
 * If an attendee creates a profile, promotes them to organiser atomically and
 * issues a fresh JWT reflecting the upgraded role.
 */
export async function upsertOwnOrganiserProfile(
  userId: number,
  input: UpsertOrganiserProfileBody,
): Promise<{ user: SafeUser; organiserProfile: OrganiserProfile; token: string }> {
  const result = await db.transaction(async (tx) => {
    const user = await findUserById(userId, tx);
    if (!user) {
      throw new NotFoundError('User account not found');
    }

    let updatedUser = user;
    if (user.role === 'attendee') {
      const promoted = await updateUserById(userId, { role: 'organiser' }, tx);
      if (promoted) {
        updatedUser = promoted;
      }
    }

    const existing = await findOrganiserProfileByUserId(userId, tx);
    const profilePayload = {
      organisationName: input.organisationName,
      bio: input.bio ?? null,
      websiteUrl: input.websiteUrl ?? null,
      contactEmail: input.contactEmail ?? null,
      logoUrl: input.logoUrl ?? null,
    };

    const organiserProfile = existing
      ? await updateOrganiserProfileByUserId(userId, profilePayload, tx)
      : await createOrganiserProfile({ userId, ...profilePayload }, tx);

    if (!organiserProfile) {
      throw new NotFoundError('Failed to save organiser profile');
    }

    return { user: updatedUser, organiserProfile };
  });

  const token = signAuthToken({
    id: result.user.id,
    email: result.user.email,
    role: result.user.role,
  });

  return {
    user: toSafeUser(result.user),
    organiserProfile: result.organiserProfile,
    token,
  };
}

/** Returns public details and published event count for an organiser. */
export async function getPublicOrganiserProfile(userId: number): Promise<PublicOrganiserRecord> {
  const profile = await findPublicOrganiserByUserId(userId);
  if (!profile) {
    throw new NotFoundError('Organiser not found');
  }
  return profile;
}
