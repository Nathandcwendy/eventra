/**
 * Event business logic service.
 * Enforces strict organiser ownership, ADR-009 status transitions (including time-aware
 * completion and booking-safe deletion), and hydrated event read models.
 */

import { db } from '../db/connection.js';
import type { Event, EventStatus, TicketType } from '../db/schema.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError.js';
import { findCategoriesByIds } from '../repositories/category.repository.js';
import {
  cancelConfirmedReservationsForEvent,
  countActiveReservationsForEvent,
  countAllReservationsForEvent,
  createEvent,
  deleteEventById,
  findEventById,
  findEventWithOrganiserById,
  getCategoriesByEventIds,
  getSalesSummariesByEventIds,
  lockEventById,
  queryManagedEvents,
  queryPublicEvents,
  replaceEventCategories,
  updateEventById,
  type EventCategoryTag,
  type EventOrganiserSummary,
  type EventSalesSummary,
} from '../repositories/event.repository.js';
import {
  countTicketTypesByEventId,
  createTicketTypes,
  getTicketSummariesByEventIds,
  listTicketTypesByEventId,
} from '../repositories/ticketType.repository.js';
import { computeEffectiveEventStatus } from '../utils/eventStatus.js';
import type { AuthenticatedUser } from '../utils/jwt.js';
import { buildPaginationMeta, type PaginationMeta } from '../utils/pagination.js';
import { generateUniqueEventSlug } from '../utils/slug.js';
import type {
  CreateEventBody,
  ListMyEventsQuery,
  ListPublicEventsQuery,
  UpdateEventBody,
} from '../validators/event.validator.js';

export interface HydratedEventSummary extends Event {
  effectiveStatus: EventStatus;
  organiser: EventOrganiserSummary;
  categories: EventCategoryTag[];
  pricing: {
    minPrice: number | null;
    maxPrice: number | null;
    totalCapacity: number;
    totalAvailable: number;
    tierCount: number;
  };
}

export interface HydratedManagedEvent extends HydratedEventSummary {
  sales: EventSalesSummary;
}

export interface SerializedTicketType extends Omit<TicketType, 'price'> {
  price: number;
}

export interface HydratedEventDetail extends Omit<HydratedEventSummary, 'pricing'> {
  ticketTypes: SerializedTicketType[];
}

/** Verifies the acting user owns the event or holds the admin role. */
export function assertEventOwnership(event: Event, actor: AuthenticatedUser): void {
  if (actor.role !== 'admin' && event.organiserId !== actor.id) {
    throw new ForbiddenError('You can only manage events that you own');
  }
}

/** Serializes DECIMAL price strings from MySQL into clean JSON numbers. */
export function serializeTicketType(tier: TicketType): SerializedTicketType {
  return {
    ...tier,
    price: Number(tier.price),
  };
}

/** Searches and lists public events with pricing, category, and organiser hydration. */
export async function listPublicEvents(
  query: ListPublicEventsQuery,
): Promise<{ items: HydratedEventSummary[]; meta: PaginationMeta }> {
  const { rows, total } = await queryPublicEvents(query);
  const eventIds = rows.map((row) => row.event.id);

  const [categoriesMap, ticketSummaryMap] = await Promise.all([
    getCategoriesByEventIds(eventIds),
    getTicketSummariesByEventIds(eventIds),
  ]);

  const now = new Date();
  const items: HydratedEventSummary[] = rows.map(({ event, organiser }) => ({
    ...event,
    effectiveStatus: computeEffectiveEventStatus(event.status, event.endTime, now),
    organiser,
    categories: categoriesMap.get(event.id) ?? [],
    pricing: ticketSummaryMap.get(event.id) ?? {
      minPrice: null,
      maxPrice: null,
      totalCapacity: 0,
      totalAvailable: 0,
      tierCount: 0,
    },
  }));

  return {
    items,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

/** Lists events owned by the authenticated organiser with ticket & revenue summaries. */
export async function listOrganiserEvents(
  organiserId: number,
  query: ListMyEventsQuery,
): Promise<{ items: HydratedManagedEvent[]; meta: PaginationMeta }> {
  return listManagedEventsInternal({
    organiserId,
    status: query.status,
    q: query.q,
    page: query.page,
    limit: query.limit,
  });
}

/** Admin: lists all events across all organisers for platform moderation. */
export async function listAllEventsForAdmin(
  query: ListMyEventsQuery,
): Promise<{ items: HydratedManagedEvent[]; meta: PaginationMeta }> {
  return listManagedEventsInternal({
    status: query.status,
    q: query.q,
    page: query.page,
    limit: query.limit,
  });
}

async function listManagedEventsInternal(options: {
  organiserId?: number;
  status?: EventStatus;
  q?: string;
  page: number;
  limit: number;
}): Promise<{ items: HydratedManagedEvent[]; meta: PaginationMeta }> {
  const { rows, total } = await queryManagedEvents(options);
  const eventIds = rows.map((row) => row.event.id);

  const [categoriesMap, ticketSummaryMap, salesMap] = await Promise.all([
    getCategoriesByEventIds(eventIds),
    getTicketSummariesByEventIds(eventIds),
    getSalesSummariesByEventIds(eventIds),
  ]);

  const now = new Date();
  const items: HydratedManagedEvent[] = rows.map(({ event, organiser }) => ({
    ...event,
    effectiveStatus: computeEffectiveEventStatus(event.status, event.endTime, now),
    organiser,
    categories: categoriesMap.get(event.id) ?? [],
    pricing: ticketSummaryMap.get(event.id) ?? {
      minPrice: null,
      maxPrice: null,
      totalCapacity: 0,
      totalAvailable: 0,
      tierCount: 0,
    },
    sales: salesMap.get(event.id) ?? {
      confirmedReservations: 0,
      checkedInReservations: 0,
      ticketsSold: 0,
      totalRevenue: 0,
    },
  }));

  return {
    items,
    meta: buildPaginationMeta(options.page, options.limit, total),
  };
}

/**
 * Fetches full event details including categories, organiser, and ticket tiers.
 * Draft events are hidden (404) from everyone except the owning organiser and admins.
 */
export async function getEventDetailById(
  eventId: number,
  viewer?: AuthenticatedUser,
): Promise<HydratedEventDetail> {
  const record = await findEventWithOrganiserById(eventId);
  if (!record) {
    throw new NotFoundError('Event not found');
  }

  const isOwnerOrAdmin =
    Boolean(viewer) && (viewer?.role === 'admin' || viewer?.id === record.event.organiserId);

  if (record.event.status === 'draft' && !isOwnerOrAdmin) {
    throw new NotFoundError('Event not found');
  }

  const [categoriesMap, tiers] = await Promise.all([
    getCategoriesByEventIds([eventId]),
    listTicketTypesByEventId(eventId),
  ]);

  return {
    ...record.event,
    effectiveStatus: computeEffectiveEventStatus(record.event.status, record.event.endTime),
    organiser: record.organiser,
    categories: categoriesMap.get(eventId) ?? [],
    ticketTypes: tiers.map(serializeTicketType),
  };
}

/**
 * Creates a new draft event with categories and optional initial ticket tiers atomically.
 */
export async function createNewEvent(
  organiserId: number,
  input: CreateEventBody,
): Promise<HydratedEventDetail> {
  const existingCategories = await findCategoriesByIds(input.categoryIds);
  if (existingCategories.length !== input.categoryIds.length) {
    throw new ValidationError('One or more selected categories do not exist');
  }

  // Ensure initial ticket tier names do not collide within the same event.
  if (input.ticketTypes && input.ticketTypes.length > 0) {
    const seenNames = new Set<string>();
    for (const tier of input.ticketTypes) {
      const key = tier.name.toLowerCase();
      if (seenNames.has(key)) {
        throw new ValidationError(`Duplicate ticket tier name: "${tier.name}"`);
      }
      seenNames.add(key);
    }
  }

  const createdEvent = await db.transaction(async (tx) => {
    const event = await createEvent(
      {
        organiserId,
        title: input.title,
        slug: generateUniqueEventSlug(input.title),
        description: input.description,
        venueName: input.venueName,
        venueAddress: input.venueAddress,
        city: input.city,
        startTime: input.startTime,
        endTime: input.endTime,
        bannerImageUrl: input.bannerImageUrl ?? null,
        status: 'draft',
      },
      tx,
    );

    await replaceEventCategories(event.id, input.categoryIds, tx);

    if (input.ticketTypes && input.ticketTypes.length > 0) {
      await createTicketTypes(
        input.ticketTypes.map((tier) => ({
          eventId: event.id,
          name: tier.name,
          description: tier.description ?? null,
          price: tier.price.toFixed(2),
          totalQuantity: tier.totalQuantity,
          availableQuantity: tier.totalQuantity,
        })),
        tx,
      );
    }

    return event;
  });

  return getEventDetailById(createdEvent.id, {
    id: organiserId,
    email: '',
    role: 'organiser',
  });
}

/**
 * Updates metadata and/or categories on an event owned by the actor (or admin).
 * Cancelled and completed events are immutable to preserve historical accuracy.
 */
export async function updateExistingEvent(
  eventId: number,
  actor: AuthenticatedUser,
  input: UpdateEventBody,
): Promise<HydratedEventDetail> {
  const existing = await findEventById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(existing, actor);

  const effectiveStatus = computeEffectiveEventStatus(existing.status, existing.endTime);
  if (effectiveStatus === 'cancelled' || effectiveStatus === 'completed') {
    throw new ConflictError(`Cannot edit an event that is already ${effectiveStatus}`);
  }

  const nextStartTime = input.startTime ?? existing.startTime;
  const nextEndTime = input.endTime ?? existing.endTime;
  if (nextEndTime.getTime() <= nextStartTime.getTime()) {
    throw new ValidationError('endTime must be after startTime');
  }

  if (input.categoryIds) {
    const foundCategories = await findCategoriesByIds(input.categoryIds);
    if (foundCategories.length !== input.categoryIds.length) {
      throw new ValidationError('One or more selected categories do not exist');
    }
  }

  await db.transaction(async (tx) => {
    const updates: Partial<Omit<Event, 'id' | 'organiserId' | 'slug'>> = {};
    if (input.title !== undefined) updates.title = input.title;
    if (input.description !== undefined) updates.description = input.description;
    if (input.venueName !== undefined) updates.venueName = input.venueName;
    if (input.venueAddress !== undefined) updates.venueAddress = input.venueAddress;
    if (input.city !== undefined) updates.city = input.city;
    if (input.startTime !== undefined) updates.startTime = input.startTime;
    if (input.endTime !== undefined) updates.endTime = input.endTime;
    if (input.bannerImageUrl !== undefined) updates.bannerImageUrl = input.bannerImageUrl;

    if (Object.keys(updates).length > 0) {
      await updateEventById(eventId, updates, tx);
    }

    if (input.categoryIds) {
      await replaceEventCategories(eventId, input.categoryIds, tx);
    }
  });

  return getEventDetailById(eventId, actor);
}

/**
 * Transitions an event's lifecycle status strictly according to ADR-009.
 * Cancelling an event atomically cancels its confirmed reservations inside a transaction.
 */
export async function transitionEventStatus(
  eventId: number,
  actor: AuthenticatedUser,
  targetStatus: EventStatus,
): Promise<{ event: HydratedEventDetail; cancelledReservationsCount: number }> {
  let cancelledReservationsCount = 0;

  await db.transaction(async (tx) => {
    const event = await lockEventById(eventId, tx);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    assertEventOwnership(event, actor);

    const now = new Date();
    const effectiveCurrent = computeEffectiveEventStatus(event.status, event.endTime, now);

    if (effectiveCurrent === targetStatus && event.status === targetStatus) {
      return;
    }

    if (effectiveCurrent === 'cancelled') {
      throw new ConflictError('A cancelled event cannot transition to another status');
    }

    if (effectiveCurrent === 'completed') {
      throw new ConflictError('A completed event cannot transition to another status');
    }

    if (targetStatus === 'published') {
      if (effectiveCurrent !== 'draft') {
        throw new ConflictError(`Cannot publish an event from status "${effectiveCurrent}"`);
      }
      if (event.endTime.getTime() <= now.getTime()) {
        throw new ValidationError('Cannot publish an event whose endTime is already in the past');
      }
      const tierCount = await countTicketTypesByEventId(eventId, tx);
      if (tierCount < 1) {
        throw new ValidationError('Add at least one ticket type before publishing this event');
      }
      await updateEventById(eventId, { status: 'published' }, tx);
      return;
    }

    if (targetStatus === 'draft') {
      if (effectiveCurrent !== 'published') {
        throw new ConflictError(`Cannot unpublish an event from status "${effectiveCurrent}"`);
      }
      const activeBookings = await countActiveReservationsForEvent(eventId, tx);
      if (activeBookings > 0) {
        throw new ConflictError(
          'Cannot unpublish an event that has active reservations; cancel the event instead',
          { activeBookings },
        );
      }
      await updateEventById(eventId, { status: 'draft' }, tx);
      return;
    }

    if (targetStatus === 'cancelled') {
      await updateEventById(eventId, { status: 'cancelled' }, tx);
      cancelledReservationsCount = await cancelConfirmedReservationsForEvent(eventId, now, tx);
      return;
    }

    if (targetStatus === 'completed') {
      if (effectiveCurrent !== 'published') {
        throw new ConflictError('Only published events can be marked as completed');
      }
      await updateEventById(eventId, { status: 'completed' }, tx);
    }
  });

  const detail = await getEventDetailById(eventId, actor);
  return { event: detail, cancelledReservationsCount };
}

/**
 * Hard-deletes an event only if it has zero reservations (ADR-009 booking-safe deletion).
 */
export async function deleteExistingEvent(
  eventId: number,
  actor: AuthenticatedUser,
): Promise<void> {
  const existing = await findEventById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }
  assertEventOwnership(existing, actor);

  const totalReservations = await countAllReservationsForEvent(eventId);
  if (totalReservations > 0) {
    throw new ConflictError(
      'Cannot delete an event that has existing reservations; cancel the event instead to preserve booking history',
      { totalReservations },
    );
  }

  await deleteEventById(eventId);
}
