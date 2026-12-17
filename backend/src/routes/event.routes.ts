/**
 * Event routes mounted at /api/v1/events, including nested ticket-types and event reservations.
 */

import { Router } from 'express';
import {
  createEventController,
  deleteEventController,
  getEventByIdController,
  listMyEventsController,
  listPublicEventsController,
  updateEventController,
  updateEventStatusController,
} from '../controllers/event.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  createEventBodySchema,
  listMyEventsQuerySchema,
  listPublicEventsQuerySchema,
  updateEventBodySchema,
  updateEventStatusBodySchema,
} from '../validators/event.validator.js';
import { eventReservationRouter } from './reservation.routes.js';
import { ticketTypeRouter } from './ticketType.routes.js';

export const eventRouter = Router();

eventRouter.get('/', validate({ query: listPublicEventsQuerySchema }), listPublicEventsController);

// Mount /mine before /:id so Express never matches "mine" as a numeric event ID.
eventRouter.get(
  '/mine',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ query: listMyEventsQuerySchema }),
  listMyEventsController,
);

eventRouter.post(
  '/',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ body: createEventBodySchema }),
  createEventController,
);

eventRouter.get('/:id', optionalAuth, validate({ params: idParamSchema }), getEventByIdController);

eventRouter.patch(
  '/:id',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: idParamSchema, body: updateEventBodySchema }),
  updateEventController,
);

eventRouter.patch(
  '/:id/status',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: idParamSchema, body: updateEventStatusBodySchema }),
  updateEventStatusController,
);

eventRouter.delete(
  '/:id',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: idParamSchema }),
  deleteEventController,
);

eventRouter.use('/:eventId/ticket-types', ticketTypeRouter);
eventRouter.use('/:eventId/reservations', eventReservationRouter);
