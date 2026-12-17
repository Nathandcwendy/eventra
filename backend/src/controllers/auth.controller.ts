/**
 * Authentication HTTP controllers translating validated Express requests
 * into auth.service calls and uniform { data } JSON responses.
 */

import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { getValidated } from '../middleware/validate.js';
import {
  getCurrentUserProfile,
  loginUser,
  registerUser,
  updateCurrentUserProfile,
} from '../services/auth.service.js';
import type { LoginBody, RegisterBody, UpdateMeBody } from '../validators/auth.validator.js';

/** POST /api/v1/auth/register */
export async function registerController(_req: Request, res: Response): Promise<void> {
  const { body } = getValidated<RegisterBody>(res);
  const result = await registerUser(body);
  res.status(201).json({ data: result });
}

/** POST /api/v1/auth/login */
export async function loginController(_req: Request, res: Response): Promise<void> {
  const { body } = getValidated<LoginBody>(res);
  const result = await loginUser(body);
  res.status(200).json({ data: result });
}

/** GET /api/v1/auth/me */
export async function getMeController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const result = await getCurrentUserProfile(req.user.id);
  res.status(200).json({ data: result });
}

/** PATCH /api/v1/auth/me */
export async function updateMeController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body } = getValidated<UpdateMeBody>(res);
  const user = await updateCurrentUserProfile(req.user.id, body);
  res.status(200).json({ data: { user } });
}
