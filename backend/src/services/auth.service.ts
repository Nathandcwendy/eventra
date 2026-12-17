/**
 * Authentication business logic service.
 * Handles registration, password hashing (bcrypt), login, JWT issuance,
 * and authenticated account profile updates.
 */

import bcrypt from 'bcrypt';
import { db } from '../db/connection.js';
import type { OrganiserProfile, User } from '../db/schema.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError.js';
import {
  createOrganiserProfile,
  findOrganiserProfileByUserId,
} from '../repositories/organiserProfile.repository.js';
import {
  createUser,
  findUserByEmail,
  findUserById,
  updateUserById,
} from '../repositories/user.repository.js';
import { signAuthToken } from '../utils/jwt.js';
import type { LoginBody, RegisterBody, UpdateMeBody } from '../validators/auth.validator.js';

const BCRYPT_SALT_ROUNDS = 12;

export interface SafeUser {
  id: number;
  fullName: string;
  email: string;
  role: User['role'];
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthResponsePayload {
  user: SafeUser;
  organiserProfile: OrganiserProfile | null;
  token: string;
}

/** Strips passwordHash before returning a user object in API responses. */
export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Registers a new attendee or organiser account inside a DB transaction.
 * Automatically creates an initial organiser_profile when signing up as organiser.
 */
export async function registerUser(input: RegisterBody): Promise<AuthResponsePayload> {
  const normalizedEmail = input.email.toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const { user, organiserProfile } = await db.transaction(async (tx) => {
    const createdUser = await createUser(
      {
        fullName: input.fullName,
        email: normalizedEmail,
        passwordHash,
        role: input.role,
      },
      tx,
    );

    let createdProfile: OrganiserProfile | null = null;
    if (input.role === 'organiser') {
      createdProfile = await createOrganiserProfile(
        {
          userId: createdUser.id,
          organisationName: input.organisationName ?? `${input.fullName} Events`,
          contactEmail: normalizedEmail,
        },
        tx,
      );
    }

    return { user: createdUser, organiserProfile: createdProfile };
  });

  const token = signAuthToken({ id: user.id, email: user.email, role: user.role });

  return {
    user: toSafeUser(user),
    organiserProfile,
    token,
  };
}

/**
 * Authenticates an existing user with email + password and issues a Bearer JWT.
 */
export async function loginUser(input: LoginBody): Promise<AuthResponsePayload> {
  const normalizedEmail = input.email.toLowerCase();
  const user = await findUserByEmail(normalizedEmail);

  // Use a uniform error message so login cannot be abused to enumerate registered emails.
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const organiserProfile = await findOrganiserProfileByUserId(user.id);
  const token = signAuthToken({ id: user.id, email: user.email, role: user.role });

  return {
    user: toSafeUser(user),
    organiserProfile,
    token,
  };
}

/**
 * Loads the authenticated user and their organiser profile (if one exists).
 */
export async function getCurrentUserProfile(
  userId: number,
): Promise<{ user: SafeUser; organiserProfile: OrganiserProfile | null }> {
  const user = await findUserById(userId);
  if (!user) {
    throw new NotFoundError('User account not found');
  }

  const organiserProfile = await findOrganiserProfileByUserId(user.id);
  return { user: toSafeUser(user), organiserProfile };
}

/**
 * Updates the authenticated user's display name and/or password.
 */
export async function updateCurrentUserProfile(
  userId: number,
  input: UpdateMeBody,
): Promise<SafeUser> {
  const user = await findUserById(userId);
  if (!user) {
    throw new NotFoundError('User account not found');
  }

  const updates: Partial<{ fullName: string; passwordHash: string }> = {};
  if (input.fullName) {
    updates.fullName = input.fullName;
  }

  if (input.newPassword && input.currentPassword) {
    const validCurrent = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!validCurrent) {
      throw new UnauthorizedError('Current password is incorrect');
    }
    updates.passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_SALT_ROUNDS);
  }

  const updated = await updateUserById(userId, updates);
  if (!updated) {
    throw new NotFoundError('User account not found');
  }

  return toSafeUser(updated);
}
