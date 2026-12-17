/**
 * Ticket type business logic service.
 * Enforces event ownership, duplicate tier-name guards, and transactional capacity updates
 * so total_quantity can never be reduced below already-sold seats (ADR-014).
 */

import { db } from '../db/connection.js';
import { ConflictError, NotFoundError } from '../errors/AppError.js';
import { findEventById } from '../repositories/event.repository.js';
import {
  countReservationsByTicketTypeId,
  countTicketTypesByEventId,
  createTicketType,
  deleteTicketTypeById,
  findTicketTypeByEventAndName,
  findTicketTypeById,
  listTicketTypesByEventId,
  lockTicketTypeById,
  updateTicketTypeById,
} from '../repositories/ticketType.repository.js';
import { computeEffectiveEventStatus } from '../utils/eventStatus.js';
import type { AuthenticatedUser } from '../utils/jwt.js';
import {
  assertEventOwnership,
  serializeTicketType,
  type SerializedTicketType,
} from './event.service.js';
import type {
  CreateTicketTypeBody,
  UpdateTicketTypeBody,
} from '../validators/ticketType.validator.js';

/** Lists ticket tiers for an event, honoring draft visibility rules. */
export async function listEventTicketTypes(
  eventId: number,
  viewer?: AuthenticatedUser,
): Promise<SerializedTicketType[]> {
  const event = await findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }

  const isOwnerOrAdmin =
    Boolean(viewer) && (viewer?.role === 'admin' || viewer?.id === event.organiserId);

  if (event.status === 'draft' && !isOwnerOrAdmin) {
    throw new NotFoundError('Event not found');
  }

  const tiers = await listTicketTypesByEventId(eventId);
  return tiers.map(serializeTicketType);
}

/** Creates a new ticket tier under an organiser's event. */
export async function createEventTicketType(
  eventId: number,
  actor: AuthenticatedUser,
  input: CreateTicketTypeBody,
): Promise<SerializedTicketType> {
  const event = await findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(event, actor);

  const effectiveStatus = computeEffectiveEventStatus(event.status, event.endTime);
  if (effectiveStatus === 'cancelled' || effectiveStatus === 'completed') {
    throw new ConflictError(`Cannot add ticket tiers to a ${effectiveStatus} event`);
  }

  const duplicate = await findTicketTypeByEventAndName(eventId, input.name);
  if (duplicate) {
    throw new ConflictError(`A ticket tier named "${input.name}" already exists for this event`);
  }

  const created = await createTicketType({
    eventId,
    name: input.name,
    description: input.description ?? null,
    price: input.price.toFixed(2),
    totalQuantity: input.totalQuantity,
    availableQuantity: input.totalQuantity,
  });

  return serializeTicketType(created);
}

/**
 * Updates a ticket tier inside a transaction with SELECT ... FOR UPDATE.
 * Prevents reducing total_quantity below already-sold seats and recalculates available_quantity.
 */
export async function updateEventTicketType(
  eventId: number,
  ticketTypeId: number,
  actor: AuthenticatedUser,
  input: UpdateTicketTypeBody,
): Promise<SerializedTicketType> {
  const event = await findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(event, actor);

  const effectiveStatus = computeEffectiveEventStatus(event.status, event.endTime);
  if (effectiveStatus === 'cancelled' || effectiveStatus === 'completed') {
    throw new ConflictError(`Cannot edit ticket tiers on a ${effectiveStatus} event`);
  }

  const updated = await db.transaction(async (tx) => {
    const locked = await lockTicketTypeById(ticketTypeId, tx);
    if (!locked || locked.eventId !== eventId) {
      throw new NotFoundError('Ticket type not found for this event');
    }

    if (input.name !== undefined && input.name.toLowerCase() !== locked.name.toLowerCase()) {
      const duplicate = await findTicketTypeByEventAndName(eventId, input.name, tx);
      if (duplicate && duplicate.id !== ticketTypeId) {
        throw new ConflictError(
          `A ticket tier named "${input.name}" already exists for this event`,
        );
      }
    }

    const updates: Partial<{
      name: string;
      description: string | null;
      price: string;
      totalQuantity: number;
      availableQuantity: number;
    }> = {};

    if (input.name !== undefined) updates.name = input.name;
    if (input.description !== undefined) updates.description = input.description;
    if (input.price !== undefined) updates.price = input.price.toFixed(2);

    if (input.totalQuantity !== undefined) {
      const soldCount = locked.totalQuantity - locked.availableQuantity;
      if (input.totalQuantity < soldCount) {
        throw new ConflictError(
          `Cannot set totalQuantity (${input.totalQuantity}) below tickets already sold (${soldCount})`,
          { soldCount },
        );
      }
      updates.totalQuantity = input.totalQuantity;
      updates.availableQuantity = input.totalQuantity - soldCount;
    }

    const saved = await updateTicketTypeById(ticketTypeId, updates, tx);
    if (!saved) {
      throw new NotFoundError('Ticket type not found');
    }
    return saved;
  });

  return serializeTicketType(updated);
}

/**
 * Deletes a ticket tier only when zero reservations reference it and
 * deleting it would not leave a published event with zero ticket tiers.
 */
export async function deleteEventTicketType(
  eventId: number,
  ticketTypeId: number,
  actor: AuthenticatedUser,
): Promise<void> {
  const event = await findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(event, actor);

  const tier = await findTicketTypeById(ticketTypeId);
  if (!tier || tier.eventId !== eventId) {
    throw new NotFoundError('Ticket type not found for this event');
  }

  const linkedReservations = await countReservationsByTicketTypeId(ticketTypeId);
  if (linkedReservations > 0) {
    throw new ConflictError('Cannot delete a ticket tier that already has reservations', {
      linkedReservations,
    });
  }

  if (event.status === 'published') {
    const tierCount = await countTicketTypesByEventId(eventId);
    if (tierCount <= 1) {
      throw new ConflictError(
        'Cannot delete the last ticket tier of a published event; unpublish or add another tier first',
      );
    }
  }

  await deleteTicketTypeById(ticketTypeId);
}
