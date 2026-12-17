/**
 * Reservation business logic service implementing atomic ticket inventory protection (ADR-010, ADR-014).
 * Uses InnoDB row-level locks (SELECT ... FOR UPDATE) for booking and cancellation
 * so concurrent requests can never oversell or corrupt available_quantity.
 */

import { db } from '../db/connection.js';
import type { EventStatus, ReservationStatus } from '../db/schema.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors/AppError.js';
import { findEventById } from '../repositories/event.repository.js';
import {
  createReservation,
  findHydratedReservationById,
  lockReservationById,
  queryEventReservations,
  queryUserReservations,
  updateReservationById,
  type EventReservationsSummary,
  type ReservationDetailRow,
} from '../repositories/reservation.repository.js';
import { lockTicketTypeById, updateTicketTypeById } from '../repositories/ticketType.repository.js';
import { generateBookingReference } from '../utils/bookingReference.js';
import { computeEffectiveEventStatus } from '../utils/eventStatus.js';
import type { AuthenticatedUser } from '../utils/jwt.js';
import { buildPaginationMeta, type PaginationMeta } from '../utils/pagination.js';
import { assertEventOwnership } from './event.service.js';
import type {
  CreateReservationBody,
  ListEventReservationsQuery,
  ListMyReservationsQuery,
} from '../validators/reservation.validator.js';

export interface SerializedReservation {
  id: number;
  bookingReference: string;
  userId: number;
  eventId: number;
  ticketTypeId: number;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: ReservationStatus;
  cancelledAt: Date | null;
  checkedInAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  attendee: {
    id: number;
    fullName: string;
    email: string;
  };
  event: {
    id: number;
    organiserId: number;
    title: string;
    slug: string;
    venueName: string;
    city: string;
    startTime: Date;
    endTime: Date;
    bannerImageUrl: string | null;
    status: EventStatus;
    effectiveStatus: EventStatus;
  };
  ticketType: {
    id: number;
    name: string;
    price: number;
  };
}

function serializeReservationRow(row: ReservationDetailRow): SerializedReservation {
  return {
    id: row.reservation.id,
    bookingReference: row.reservation.bookingReference,
    userId: row.reservation.userId,
    eventId: row.reservation.eventId,
    ticketTypeId: row.reservation.ticketTypeId,
    quantity: row.reservation.quantity,
    unitPrice: Number(row.reservation.unitPrice),
    totalAmount: Number(row.reservation.totalAmount),
    status: row.reservation.status,
    cancelledAt: row.reservation.cancelledAt,
    checkedInAt: row.reservation.checkedInAt,
    createdAt: row.reservation.createdAt,
    updatedAt: row.reservation.updatedAt,
    attendee: row.attendee,
    event: {
      ...row.event,
      effectiveStatus: computeEffectiveEventStatus(row.event.status, row.event.endTime),
    },
    ticketType: {
      id: row.ticketType.id,
      name: row.ticketType.name,
      price: Number(row.ticketType.price),
    },
  };
}

/**
 * Reserves 1..10 tickets inside a single InnoDB transaction using SELECT ... FOR UPDATE.
 * Snapshots unit_price and total_amount so future price edits never change historical bookings.
 */
export async function reserveTickets(
  userId: number,
  input: CreateReservationBody,
): Promise<SerializedReservation> {
  const reservationId = await db.transaction(async (tx) => {
    const tier = await lockTicketTypeById(input.ticketTypeId, tx);
    if (!tier) {
      throw new NotFoundError('Ticket type not found');
    }

    const event = await findEventById(tier.eventId, tx);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    const effectiveStatus = computeEffectiveEventStatus(event.status, event.endTime);
    if (effectiveStatus !== 'published') {
      throw new ConflictError(
        `Tickets cannot be booked because this event is currently ${effectiveStatus}`,
      );
    }

    if (tier.availableQuantity < input.quantity) {
      throw new ConflictError('Not enough tickets remaining for this tier', {
        requested: input.quantity,
        availableQuantity: tier.availableQuantity,
      });
    }

    await updateTicketTypeById(
      tier.id,
      { availableQuantity: tier.availableQuantity - input.quantity },
      tx,
    );

    const unitPriceNum = Number(tier.price);
    const totalAmountStr = (unitPriceNum * input.quantity).toFixed(2);

    return createReservation(
      {
        bookingReference: generateBookingReference(),
        userId,
        eventId: event.id,
        ticketTypeId: tier.id,
        quantity: input.quantity,
        unitPrice: unitPriceNum.toFixed(2),
        totalAmount: totalAmountStr,
        status: 'confirmed',
      },
      tx,
    );
  });

  const hydrated = await findHydratedReservationById(reservationId);
  if (!hydrated) {
    throw new NotFoundError('Reservation not found');
  }
  return serializeReservationRow(hydrated);
}

/** Lists the authenticated attendee's booking history. */
export async function listMyReservations(
  userId: number,
  query: ListMyReservationsQuery,
): Promise<{ items: SerializedReservation[]; meta: PaginationMeta }> {
  const { rows, total } = await queryUserReservations({
    userId,
    timeframe: query.timeframe,
    status: query.status,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(serializeReservationRow),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/** Loads a single reservation if the actor is the attendee, event organiser, or admin. */
export async function getReservationDetail(
  reservationId: number,
  actor: AuthenticatedUser,
): Promise<SerializedReservation> {
  const row = await findHydratedReservationById(reservationId);
  if (!row) {
    throw new NotFoundError('Reservation not found');
  }

  const canAccess =
    actor.role === 'admin' ||
    row.reservation.userId === actor.id ||
    row.event.organiserId === actor.id;

  if (!canAccess) {
    throw new ForbiddenError('You do not have permission to view this reservation');
  }

  return serializeReservationRow(row);
}

/**
 * Atomically cancels a confirmed reservation before event.start_time and
 * restores the reserved seats to ticket_types.available_quantity.
 */
export async function cancelReservation(
  reservationId: number,
  actor: AuthenticatedUser,
): Promise<SerializedReservation> {
  await db.transaction(async (tx) => {
    const locked = await lockReservationById(reservationId, tx);
    if (!locked) {
      throw new NotFoundError('Reservation not found');
    }

    const event = await findEventById(locked.eventId, tx);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    const canCancel =
      actor.role === 'admin' || locked.userId === actor.id || event.organiserId === actor.id;
    if (!canCancel) {
      throw new ForbiddenError('You do not have permission to cancel this reservation');
    }

    if (locked.status !== 'confirmed') {
      throw new ConflictError(`Cannot cancel a reservation with status "${locked.status}"`);
    }

    const now = new Date();
    if (event.startTime.getTime() <= now.getTime()) {
      throw new ConflictError('Reservations can only be cancelled before the event starts');
    }

    const tier = await lockTicketTypeById(locked.ticketTypeId, tx);
    if (!tier) {
      throw new NotFoundError('Ticket type not found');
    }

    // Clamp restored availability to totalQuantity as a defensive guard against data drift.
    const nextAvailable = Math.min(tier.totalQuantity, tier.availableQuantity + locked.quantity);

    await updateTicketTypeById(tier.id, { availableQuantity: nextAvailable }, tx);
    await updateReservationById(locked.id, { status: 'cancelled', cancelledAt: now }, tx);
  });

  const hydrated = await findHydratedReservationById(reservationId);
  if (!hydrated) {
    throw new NotFoundError('Reservation not found');
  }
  return serializeReservationRow(hydrated);
}

/** Lists attendee reservations and aggregate sales metrics for an organiser's event. */
export async function listReservationsForEvent(
  eventId: number,
  actor: AuthenticatedUser,
  query: ListEventReservationsQuery,
): Promise<{
  items: SerializedReservation[];
  summary: EventReservationsSummary;
  meta: PaginationMeta;
}> {
  const event = await findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(event, actor);

  const { rows, total, summary } = await queryEventReservations({
    eventId,
    status: query.status,
    ticketTypeId: query.ticketTypeId,
    q: query.q,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(serializeReservationRow),
    summary,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/** Marks a confirmed reservation as checked_in (owning organiser or admin only). */
export async function checkInReservation(
  eventId: number,
  reservationId: number,
  actor: AuthenticatedUser,
): Promise<SerializedReservation> {
  const event = await findEventById(eventId);
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(event, actor);

  await db.transaction(async (tx) => {
    const locked = await lockReservationById(reservationId, tx);
    if (!locked || locked.eventId !== eventId) {
      throw new NotFoundError('Reservation not found for this event');
    }

    if (locked.status === 'checked_in') {
      throw new ConflictError('This reservation has already been checked in');
    }

    if (locked.status !== 'confirmed') {
      throw new ConflictError(`Cannot check in a reservation with status "${locked.status}"`);
    }

    await updateReservationById(locked.id, { status: 'checked_in', checkedInAt: new Date() }, tx);
  });

  const hydrated = await findHydratedReservationById(reservationId);
  if (!hydrated) {
    throw new NotFoundError('Reservation not found');
  }
  return serializeReservationRow(hydrated);
}
