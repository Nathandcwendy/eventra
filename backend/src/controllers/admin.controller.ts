/**
 * Admin HTTP controllers for platform overview analytics and event moderation.
 */

import type { Request, Response } from 'express';
import { getValidated } from '../middleware/validate.js';
import { getAdminOverviewMetrics } from '../repositories/admin.repository.js';
import { listAllEventsForAdmin } from '../services/event.service.js';
import type { ListMyEventsQuery } from '../validators/event.validator.js';

/** GET /api/v1/admin/overview */
export async function adminOverviewController(_req: Request, res: Response): Promise<void> {
  const metrics = await getAdminOverviewMetrics();
  res.status(200).json({ data: metrics });
}

/** GET /api/v1/admin/events */
export async function adminListEventsController(_req: Request, res: Response): Promise<void> {
  const { query } = getValidated<unknown, ListMyEventsQuery>(res);
  const { items, meta } = await listAllEventsForAdmin(query);
  res.status(200).json({ data: items, meta });
}
