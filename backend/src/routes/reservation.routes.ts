/**
 * Reservation routes:
 * - reservationRouter mounted at /api/v1/reservations
 * - eventReservationRouter mounted at /api/v1/events/:eventId/reservations
 */

import { Router } from 'express';
import {
  cancelReservationController,
  checkInReservationController,
  createReservationController,
  getReservationByIdController,
  listEventReservationsController,
  listMyReservationsController,
} from '../controllers/reservation.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  checkInParamsSchema,
  createReservationBodySchema,
  listEventReservationsQuerySchema,
  listMyReservationsQuerySchema,
} from '../validators/reservation.validator.js';
import { eventIdParamSchema } from '../validators/ticketType.validator.js';

export const reservationRouter = Router();

reservationRouter.post(
  '/',
  requireAuth,
  validate({ body: createReservationBodySchema }),
  createReservationController,
);
// Keep /mine before /:id so "mine" is never parsed as a numeric ID param.
reservationRouter.get(
  '/mine',
  requireAuth,
  validate({ query: listMyReservationsQuerySchema }),
  listMyReservationsController,
);
reservationRouter.get(
  '/:id',
  requireAuth,
  validate({ params: idParamSchema }),
  getReservationByIdController,
);
reservationRouter.patch(
  '/:id/cancel',
  requireAuth,
  validate({ params: idParamSchema }),
  cancelReservationController,
);

export const eventReservationRouter = Router({ mergeParams: true });

eventReservationRouter.get(
  '/',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: eventIdParamSchema, query: listEventReservationsQuerySchema }),
  listEventReservationsController,
);
eventReservationRouter.patch(
  '/:reservationId/check-in',
  requireAuth,
  requireRole('organiser', 'admin'),
  validate({ params: checkInParamsSchema }),
  checkInReservationController,
);
