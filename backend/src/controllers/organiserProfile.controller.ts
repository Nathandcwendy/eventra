/**
 * Organiser profile HTTP controllers.
 */

import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { getValidated } from '../middleware/validate.js';
import {
  getOwnOrganiserProfile,
  getPublicOrganiserProfile,
  upsertOwnOrganiserProfile,
} from '../services/organiserProfile.service.js';
import type { UpsertOrganiserProfileBody } from '../validators/organiserProfile.validator.js';

/** GET /api/v1/organiser-profile */
export async function getOwnOrganiserProfileController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const profile = await getOwnOrganiserProfile(req.user.id);
  res.status(200).json({ data: profile });
}

/** PUT /api/v1/organiser-profile */
export async function upsertOwnOrganiserProfileController(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body } = getValidated<UpsertOrganiserProfileBody>(res);
  const result = await upsertOwnOrganiserProfile(req.user.id, body);
  res.status(200).json({ data: result });
}

/** GET /api/v1/organisers/:id */
export async function getPublicOrganiserController(_req: Request, res: Response): Promise<void> {
  const { params } = getValidated<unknown, unknown, { id: number }>(res);
  const profile = await getPublicOrganiserProfile(params.id);
  res.status(200).json({ data: profile });
}
