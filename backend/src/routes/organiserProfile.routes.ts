/**
 * Organiser profile routes mounted at /api/v1/organiser-profile and /api/v1/organisers.
 */

import { Router } from 'express';
import {
  getOwnOrganiserProfileController,
  getPublicOrganiserController,
  upsertOwnOrganiserProfileController,
} from '../controllers/organiserProfile.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import { upsertOrganiserProfileBodySchema } from '../validators/organiserProfile.validator.js';

export const organiserProfileRouter = Router();

organiserProfileRouter.get(
  '/',
  requireAuth,
  requireRole('organiser', 'admin'),
  getOwnOrganiserProfileController,
);
organiserProfileRouter.put(
  '/',
  requireAuth,
  validate({ body: upsertOrganiserProfileBodySchema }),
  upsertOwnOrganiserProfileController,
);

export const publicOrganisersRouter = Router();

publicOrganisersRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  getPublicOrganiserController,
);
