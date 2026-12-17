/**
 * JWT signing and verification utilities for Bearer authentication (ADR-015).
 * Encapsulates token payload validation so downstream middleware can trust req.user.
 */

import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { USER_ROLES, type UserRole } from '../db/schema.js';
import { UnauthorizedError } from '../errors/AppError.js';

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: UserRole;
}

interface RawJwtPayload {
  sub?: string | number;
  email?: unknown;
  role?: unknown;
}

/**
 * Signs a JWT containing the user's ID, email, and role with the configured expiry.
 */
export function signAuthToken(user: AuthenticatedUser): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    subject: String(user.id),
  };

  return jwt.sign({ email: user.email, role: user.role }, env.JWT_SECRET, options);
}

/**
 * Verifies a JWT string and returns the typed AuthenticatedUser payload.
 * Throws UnauthorizedError if the token is malformed, invalid, or expired.
 */
export function verifyAuthToken(token: string): AuthenticatedUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as RawJwtPayload;
    const id = Number(decoded.sub);
    const email = typeof decoded.email === 'string' ? decoded.email : '';
    const role = decoded.role as UserRole;

    if (!Number.isInteger(id) || id <= 0 || !email || !USER_ROLES.includes(role)) {
      throw new UnauthorizedError('Invalid authentication token payload');
    }

    return { id, email, role };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}
