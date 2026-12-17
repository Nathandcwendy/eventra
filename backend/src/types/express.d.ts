/**
 * Express module augmentation attaching authenticated user identity and
 * validated Zod payloads to Request/Response locals cleanly in TypeScript.
 */

import type { AuthenticatedUser } from '../utils/jwt.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
