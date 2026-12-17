/**
 * Media upload routes mounted at /api/v1/uploads.
 */

import { Router } from 'express';
import { uploadBannerController } from '../controllers/upload.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadBannerMiddleware } from '../middleware/upload.js';

export const uploadRouter = Router();

uploadRouter.post(
  '/banner',
  requireAuth,
  requireRole('organiser', 'admin'),
  uploadBannerMiddleware,
  uploadBannerController,
);
