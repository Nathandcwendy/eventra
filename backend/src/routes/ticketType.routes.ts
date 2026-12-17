/**
 * Nested ticket type routes mounted at /api/v1/events/:eventId/ticket-types.
 */

import { Router } from 'express';
import {
  createTicketTypeController,
  deleteTicketTypeController,
  listTicketTypesController,
  updateTicketTypeController,
} from '../controllers/ticketType.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTicketTypeBodySchema,
  eventIdParamSchema,
  ticketTypeParamsSchema,
  updateTicketTypeBodySchema,
} from '../validators/ticketType.validator.js';

export const ticketTypeRouter = Router({ mergeParams: true });

ticketTypeRouter.get(
  '/',
  optionalAuth,
  validate({ params: eventIdParamSchema }),
  listTicketTypesController,
);
ticketTypeRouter.post(
  '/',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: eventIdParamSchema, body: createTicketTypeBodySchema }),
  createTicketTypeController,
);
ticketTypeRouter.patch(
  '/:ticketTypeId',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: ticketTypeParamsSchema, body: updateTicketTypeBodySchema }),
  updateTicketTypeController,
);
ticketTypeRouter.delete(
  '/:ticketTypeId',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: ticketTypeParamsSchema }),
  deleteTicketTypeController,
);
