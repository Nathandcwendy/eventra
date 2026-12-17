/**
 * Ticket type HTTP controllers nested under /api/v1/events/:eventId/ticket-types.
 */

import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { getValidated } from '../middleware/validate.js';
import {
  createEventTicketType,
  deleteEventTicketType,
  listEventTicketTypes,
  updateEventTicketType,
} from '../services/ticketType.service.js';
import type {
  CreateTicketTypeBody,
  UpdateTicketTypeBody,
} from '../validators/ticketType.validator.js';

/** GET /api/v1/events/:eventId/ticket-types */
export async function listTicketTypesController(req: Request, res: Response): Promise<void> {
  const { params } = getValidated<unknown, unknown, { eventId: number }>(res);
  const items = await listEventTicketTypes(params.eventId, req.user);
  res.status(200).json({ data: items });
}

/** POST /api/v1/events/:eventId/ticket-types */
export async function createTicketTypeController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body, params } = getValidated<CreateTicketTypeBody, unknown, { eventId: number }>(res);
  const ticketType = await createEventTicketType(params.eventId, req.user, body);
  res.status(201).json({ data: ticketType });
}

/** PATCH /api/v1/events/:eventId/ticket-types/:ticketTypeId */
export async function updateTicketTypeController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body, params } = getValidated<
    UpdateTicketTypeBody,
    unknown,
    { eventId: number; ticketTypeId: number }
  >(res);
  const ticketType = await updateEventTicketType(
    params.eventId,
    params.ticketTypeId,
    req.user,
    body,
  );
  res.status(200).json({ data: ticketType });
}

/** DELETE /api/v1/events/:eventId/ticket-types/:ticketTypeId */
export async function deleteTicketTypeController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { params } = getValidated<unknown, unknown, { eventId: number; ticketTypeId: number }>(res);
  await deleteEventTicketType(params.eventId, params.ticketTypeId, req.user);
  res.status(200).json({ data: { deleted: true, id: params.ticketTypeId } });
}
