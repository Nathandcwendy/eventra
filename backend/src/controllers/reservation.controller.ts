/**
 * Reservation HTTP controllers for attendee bookings, cancellation,
 * organiser attendee lists, and check-in.
 */

import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { getValidated } from '../middleware/validate.js';
import {
  cancelReservation,
  checkInReservation,
  getReservationDetail,
  listMyReservations,
  listReservationsForEvent,
  reserveTickets,
} from '../services/reservation.service.js';
import type {
  CreateReservationBody,
  ListEventReservationsQuery,
  ListMyReservationsQuery,
} from '../validators/reservation.validator.js';

/** POST /api/v1/reservations */
export async function createReservationController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body } = getValidated<CreateReservationBody>(res);
  const reservation = await reserveTickets(req.user.id, body);
  res.status(201).json({ data: reservation });
}

/** GET /api/v1/reservations/mine */
export async function listMyReservationsController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { query } = getValidated<unknown, ListMyReservationsQuery>(res);
  const { items, meta } = await listMyReservations(req.user.id, query);
  res.status(200).json({ data: items, meta });
}

/** GET /api/v1/reservations/:id */
export async function getReservationByIdController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { params } = getValidated<unknown, unknown, { id: number }>(res);
  const reservation = await getReservationDetail(params.id, req.user);
  res.status(200).json({ data: reservation });
}

/** PATCH /api/v1/reservations/:id/cancel */
export async function cancelReservationController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { params } = getValidated<unknown, unknown, { id: number }>(res);
  const reservation = await cancelReservation(params.id, req.user);
  res.status(200).json({ data: reservation });
}

/** GET /api/v1/events/:eventId/reservations */
export async function listEventReservationsController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { params, query } = getValidated<unknown, ListEventReservationsQuery, { eventId: number }>(
    res,
  );
  const { items, summary, meta } = await listReservationsForEvent(params.eventId, req.user, query);
  res.status(200).json({
    data: {
      summary,
      reservations: items,
    },
    meta,
  });
}

/** PATCH /api/v1/events/:eventId/reservations/:reservationId/check-in */
export async function checkInReservationController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { params } = getValidated<unknown, unknown, { eventId: number; reservationId: number }>(
    res,
  );
  const reservation = await checkInReservation(params.eventId, params.reservationId, req.user);
  res.status(200).json({ data: reservation });
}
