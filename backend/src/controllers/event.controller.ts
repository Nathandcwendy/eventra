/**
 * Event HTTP controllers for public discovery, organiser management, and CRUD.
 */

import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { getValidated } from '../middleware/validate.js';
import {
  createNewEvent,
  deleteExistingEvent,
  getEventDetailById,
  listOrganiserEvents,
  listPublicEvents,
  transitionEventStatus,
  updateExistingEvent,
} from '../services/event.service.js';
import type {
  CreateEventBody,
  ListMyEventsQuery,
  ListPublicEventsQuery,
  UpdateEventBody,
  UpdateEventStatusBody,
} from '../validators/event.validator.js';

/** GET /api/v1/events */
export async function listPublicEventsController(_req: Request, res: Response): Promise<void> {
  const { query } = getValidated<unknown, ListPublicEventsQuery>(res);
  const { items, meta } = await listPublicEvents(query);
  res.status(200).json({ data: items, meta });
}

/** GET /api/v1/events/mine */
export async function listMyEventsController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { query } = getValidated<unknown, ListMyEventsQuery>(res);
  const { items, meta } = await listOrganiserEvents(req.user.id, query);
  res.status(200).json({ data: items, meta });
}

/** GET /api/v1/events/:id */
export async function getEventByIdController(req: Request, res: Response): Promise<void> {
  const { params } = getValidated<unknown, unknown, { id: number }>(res);
  const event = await getEventDetailById(params.id, req.user);
  res.status(200).json({ data: event });
}

/** POST /api/v1/events */
export async function createEventController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body } = getValidated<CreateEventBody>(res);
  const event = await createNewEvent(req.user.id, body);
  res.status(201).json({ data: event });
}

/** PATCH /api/v1/events/:id */
export async function updateEventController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body, params } = getValidated<UpdateEventBody, unknown, { id: number }>(res);
  const event = await updateExistingEvent(params.id, req.user, body);
  res.status(200).json({ data: event });
}

/** PATCH /api/v1/events/:id/status */
export async function updateEventStatusController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { body, params } = getValidated<UpdateEventStatusBody, unknown, { id: number }>(res);
  const result = await transitionEventStatus(params.id, req.user, body.status);
  res.status(200).json({ data: result });
}

/** DELETE /api/v1/events/:id */
export async function deleteEventController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { params } = getValidated<unknown, unknown, { id: number }>(res);
  await deleteExistingEvent(params.id, req.user);
  res.status(200).json({ data: { deleted: true, id: params.id } });
}
