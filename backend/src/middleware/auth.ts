/**
 * Authentication and role-based authorization middleware (ADR-008, ADR-015).
 * Parses Bearer JWTs and enforces role access on protected Express routes.
 */

import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { UserRole } from '../db/schema.js';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { verifyAuthToken } from '../utils/jwt.js';

/**
 * Extracts a Bearer token from the Authorization header, if present.
 */
function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token;
}

/**
 * Requires a valid Bearer JWT and attaches the decoded identity to req.user.
 */
export const requireAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractBearerToken(req);
  if (!token) {
    next(new UnauthorizedError('Missing or malformed Authorization Bearer token'));
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Attaches req.user when a valid Bearer JWT is supplied; ignores missing tokens
 * so public routes can still detect owners/admins viewing draft events.
 */
export const optionalAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restricts route access to users holding one of the allowed roles.
 * Must always be mounted after requireAuth.
 */
export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('You do not have permission to access this resource'));
      return;
    }

    next();
  };
}
