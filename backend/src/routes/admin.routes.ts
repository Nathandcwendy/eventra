/**
 * Admin routes mounted at /api/v1/admin (strictly admin role only).
 */

import { Router } from 'express';
import {
  adminListEventsController,
  adminOverviewController,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listMyEventsQuerySchema } from '../validators/event.validator.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/overview', adminOverviewController);
adminRouter.get('/events', validate({ query: listMyEventsQuerySchema }), adminListEventsController);
