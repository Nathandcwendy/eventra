/**
 * Event repository isolating MySQL queries against `events`, `event_categories`,
 * and related pricing/organiser/reservation joins and aggregations.
 */

import { and, asc, count, desc, eq, gte, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import { db, type Database } from '../db/connection.js';
import {
  categories,
  eventCategories,
  events,
  organiserProfiles,
  reservations,
  users,
  type Event,
  type EventStatus,
  type NewEvent,
} from '../db/schema.js';
import { calculateOffset } from '../utils/pagination.js';

type DbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export interface EventCategoryTag {
  id: number;
  name: string;
  slug: string;
}

export interface EventOrganiserSummary {
  id: number;
  fullName: string;
  organisationName: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
}

export interface EventRowWithOrganiser {
  event: Event;
  organiser: EventOrganiserSummary;
}

export interface PublicEventFilters {
  q?: string;
  category?: string;
  city?: string;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
  timeframe: 'upcoming' | 'past' | 'all';
  sort: 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'newest';
  page: number;
  limit: number;
}

export interface EventSalesSummary {
  confirmedReservations: number;
  checkedInReservations: number;
  ticketsSold: number;
  totalRevenue: number;
}

/** Finds a raw event row by primary key ID. */
export async function findEventById(id: number, executor: DbExecutor = db): Promise<Event | null> {
  const rows = await executor.select().from(events).where(eq(events.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Locks and returns an event row inside an active transaction. */
export async function lockEventById(id: number, executor: DbExecutor): Promise<Event | null> {
  const rows = await executor.select().from(events).where(eq(events.id, id)).for('update').limit(1);
  return rows[0] ?? null;
}

/** Finds an event joined with its organiser's basic info & organiser_profile. */
export async function findEventWithOrganiserById(
  id: number,
  executor: DbExecutor = db,
): Promise<EventRowWithOrganiser | null> {
  const rows = await executor
    .select({
      event: events,
      organiserId: users.id,
      organiserFullName: users.fullName,
      organisationName: organiserProfiles.organisationName,
      logoUrl: organiserProfiles.logoUrl,
      contactEmail: organiserProfiles.contactEmail,
    })
    .from(events)
    .innerJoin(users, eq(events.organiserId, users.id))
    .leftJoin(organiserProfiles, eq(organiserProfiles.userId, users.id))
    .where(eq(events.id, id))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    event: row.event,
    organiser: {
      id: row.organiserId,
      fullName: row.organiserFullName,
      organisationName: row.organisationName ?? null,
      logoUrl: row.logoUrl ?? null,
      contactEmail: row.contactEmail ?? null,
    },
  };
}

/** Fetches category tags mapped by event ID in a single batched JOIN query. */
export async function getCategoriesByEventIds(
  eventIds: number[],
  executor: DbExecutor = db,
): Promise<Map<number, EventCategoryTag[]>> {
  const map = new Map<number, EventCategoryTag[]>();
  if (eventIds.length === 0) {
    return map;
  }

  const rows = await executor
    .select({
      eventId: eventCategories.eventId,
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
    })
    .from(eventCategories)
    .innerJoin(categories, eq(eventCategories.categoryId, categories.id))
    .where(inArray(eventCategories.eventId, eventIds))
    .orderBy(asc(categories.name));

  for (const row of rows) {
    const existing = map.get(row.eventId) ?? [];
    existing.push({ id: row.id, name: row.name, slug: row.slug });
    map.set(row.eventId, existing);
  }

  return map;
}

/** Aggregates confirmed/checked-in reservations, tickets sold, and revenue per event ID. */
export async function getSalesSummariesByEventIds(
  eventIds: number[],
): Promise<Map<number, EventSalesSummary>> {
  const map = new Map<number, EventSalesSummary>();
  if (eventIds.length === 0) {
    return map;
  }

  const rows = await db
    .select({
      eventId: reservations.eventId,
      confirmedReservations: sql<number>`SUM(CASE WHEN ${reservations.status} = 'confirmed' THEN 1 ELSE 0 END)`,
      checkedInReservations: sql<number>`SUM(CASE WHEN ${reservations.status} = 'checked_in' THEN 1 ELSE 0 END)`,
      ticketsSold: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} IN ('confirmed', 'checked_in') THEN ${reservations.quantity} ELSE 0 END), 0)`,
      totalRevenue: sql<string>`COALESCE(SUM(CASE WHEN ${reservations.status} IN ('confirmed', 'checked_in') THEN ${reservations.totalAmount} ELSE 0 END), 0)`,
    })
    .from(reservations)
    .where(inArray(reservations.eventId, eventIds))
    .groupBy(reservations.eventId);

  for (const row of rows) {
    map.set(row.eventId, {
      confirmedReservations: Number(row.confirmedReservations ?? 0),
      checkedInReservations: Number(row.checkedInReservations ?? 0),
      ticketsSold: Number(row.ticketsSold ?? 0),
      totalRevenue: Number(row.totalRevenue ?? 0),
    });
  }

  return map;
}

/** Inserts an event row and returns it. */
export async function createEvent(data: NewEvent, executor: DbExecutor = db): Promise<Event> {
  const [result] = await executor.insert(events).values(data);
  const created = await findEventById(Number(result.insertId), executor);
  if (!created) {
    throw new Error('Failed to load newly created event');
  }
  return created;
}

/** Replaces all category links for an event inside the given executor/transaction. */
export async function replaceEventCategories(
  eventId: number,
  categoryIds: number[],
  executor: DbExecutor = db,
): Promise<void> {
  await executor.delete(eventCategories).where(eq(eventCategories.eventId, eventId));
  if (categoryIds.length > 0) {
    await executor
      .insert(eventCategories)
      .values(categoryIds.map((categoryId) => ({ eventId, categoryId })));
  }
}

/** Updates mutable columns on an event row. */
export async function updateEventById(
  id: number,
  updates: Partial<Omit<NewEvent, 'id' | 'organiserId' | 'slug'>>,
  executor: DbExecutor = db,
): Promise<Event | null> {
  await executor.update(events).set(updates).where(eq(events.id, id));
  return findEventById(id, executor);
}

/** Deletes an event row by ID. */
export async function deleteEventById(id: number, executor: DbExecutor = db): Promise<void> {
  await executor.delete(events).where(eq(events.id, id));
}

/** Counts total reservations (any status) linked to an event (guards hard deletion). */
export async function countAllReservationsForEvent(
  eventId: number,
  executor: DbExecutor = db,
): Promise<number> {
  const rows = await executor
    .select({ total: count() })
    .from(reservations)
    .where(eq(reservations.eventId, eventId));
  return Number(rows[0]?.total ?? 0);
}

/** Counts active (confirmed or checked_in) reservations for an event (guards unpublishing). */
export async function countActiveReservationsForEvent(
  eventId: number,
  executor: DbExecutor = db,
): Promise<number> {
  const rows = await executor
    .select({ total: count() })
    .from(reservations)
    .where(
      and(
        eq(reservations.eventId, eventId),
        inArray(reservations.status, ['confirmed', 'checked_in']),
      ),
    );
  return Number(rows[0]?.total ?? 0);
}

/**
 * Searches and filters public events (published + completed) with pagination and sorting.
 * Applies time-aware filtering so past published events classify cleanly as "past".
 */
export async function queryPublicEvents(
  filters: PublicEventFilters,
): Promise<{ rows: EventRowWithOrganiser[]; total: number }> {
  const now = new Date();
  const conditions: SQL[] = [];

  if (filters.timeframe === 'upcoming') {
    conditions.push(eq(events.status, 'published'));
    conditions.push(gte(events.endTime, now));
  } else if (filters.timeframe === 'past') {
    const pastCondition = or(
      eq(events.status, 'completed'),
      and(eq(events.status, 'published'), lte(events.endTime, now)),
    );
    if (pastCondition) {
      conditions.push(pastCondition);
    }
  } else {
    conditions.push(inArray(events.status, ['published', 'completed']));
  }

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const searchCondition = or(
      sql`LOWER(${events.title}) LIKE LOWER(${pattern})`,
      sql`LOWER(${events.description}) LIKE LOWER(${pattern})`,
      sql`LOWER(${events.venueName}) LIKE LOWER(${pattern})`,
      sql`LOWER(${events.city}) LIKE LOWER(${pattern})`,
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (filters.city) {
    const cityPattern = `%${filters.city}%`;
    conditions.push(sql`LOWER(${events.city}) LIKE LOWER(${cityPattern})`);
  }

  if (filters.dateFrom) {
    conditions.push(gte(events.startTime, filters.dateFrom));
  }

  if (filters.dateTo) {
    conditions.push(lte(events.startTime, filters.dateTo));
  }

  if (filters.category) {
    const numericId = Number(filters.category);
    if (Number.isInteger(numericId) && numericId > 0) {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM event_categories ec WHERE ec.event_id = ${events.id} AND ec.category_id = ${numericId})`,
      );
    } else {
      conditions.push(
        sql`EXISTS (
          SELECT 1 FROM event_categories ec
          INNER JOIN categories c ON c.id = ec.category_id
          WHERE ec.event_id = ${events.id} AND c.slug = ${filters.category}
        )`,
      );
    }
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const priceClauses: SQL[] = [sql`tt.event_id = ${events.id}`];
    if (filters.minPrice !== undefined) {
      priceClauses.push(sql`tt.price >= ${filters.minPrice}`);
    }
    if (filters.maxPrice !== undefined) {
      priceClauses.push(sql`tt.price <= ${filters.maxPrice}`);
    }
    conditions.push(sql`EXISTS (SELECT 1 FROM ticket_types tt WHERE ${and(...priceClauses)})`);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countRows = await db.select({ total: count() }).from(events).where(whereClause);
  const total = Number(countRows[0]?.total ?? 0);

  if (total === 0) {
    return { rows: [], total: 0 };
  }

  const minPriceSubquery = sql`(SELECT MIN(tt.price) FROM ticket_types tt WHERE tt.event_id = ${events.id})`;
  let orderByClause: SQL;
  switch (filters.sort) {
    case 'date_desc':
      orderByClause = desc(events.startTime);
      break;
    case 'price_asc':
      orderByClause = sql`${minPriceSubquery} IS NULL ASC, ${minPriceSubquery} ASC, ${events.startTime} ASC`;
      break;
    case 'price_desc':
      orderByClause = sql`${minPriceSubquery} IS NULL ASC, ${minPriceSubquery} DESC, ${events.startTime} ASC`;
      break;
    case 'newest':
      orderByClause = desc(events.createdAt);
      break;
    case 'date_asc':
    default:
      orderByClause = asc(events.startTime);
      break;
  }

  const rawRows = await db
    .select({
      event: events,
      organiserId: users.id,
      organiserFullName: users.fullName,
      organisationName: organiserProfiles.organisationName,
      logoUrl: organiserProfiles.logoUrl,
      contactEmail: organiserProfiles.contactEmail,
    })
    .from(events)
    .innerJoin(users, eq(events.organiserId, users.id))
    .leftJoin(organiserProfiles, eq(organiserProfiles.userId, users.id))
    .where(whereClause)
    .orderBy(orderByClause)
    .limit(filters.limit)
    .offset(calculateOffset(filters.page, filters.limit));

  return {
    total,
    rows: rawRows.map((row) => ({
      event: row.event,
      organiser: {
        id: row.organiserId,
        fullName: row.organiserFullName,
        organisationName: row.organisationName ?? null,
        logoUrl: row.logoUrl ?? null,
        contactEmail: row.contactEmail ?? null,
      },
    })),
  };
}

/**
 * Lists events scoped either to a specific organiser or globally (for admin moderation).
 */
export async function queryManagedEvents(options: {
  organiserId?: number;
  status?: EventStatus;
  q?: string;
  page: number;
  limit: number;
}): Promise<{ rows: EventRowWithOrganiser[]; total: number }> {
  const conditions: SQL[] = [];

  if (options.organiserId !== undefined) {
    conditions.push(eq(events.organiserId, options.organiserId));
  }

  if (options.status) {
    const now = new Date();
    if (options.status === 'completed') {
      const completedCondition = or(
        eq(events.status, 'completed'),
        and(eq(events.status, 'published'), lte(events.endTime, now)),
      );
      if (completedCondition) {
        conditions.push(completedCondition);
      }
    } else if (options.status === 'published') {
      conditions.push(eq(events.status, 'published'));
      conditions.push(gte(events.endTime, now));
    } else {
      conditions.push(eq(events.status, options.status));
    }
  }

  if (options.q) {
    const pattern = `%${options.q}%`;
    const searchCondition = or(
      sql`LOWER(${events.title}) LIKE LOWER(${pattern})`,
      sql`LOWER(${events.city}) LIKE LOWER(${pattern})`,
      sql`LOWER(${events.venueName}) LIKE LOWER(${pattern})`,
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countRows = await db.select({ total: count() }).from(events).where(whereClause);
  const total = Number(countRows[0]?.total ?? 0);

  if (total === 0) {
    return { rows: [], total: 0 };
  }

  const rawRows = await db
    .select({
      event: events,
      organiserId: users.id,
      organiserFullName: users.fullName,
      organisationName: organiserProfiles.organisationName,
      logoUrl: organiserProfiles.logoUrl,
      contactEmail: organiserProfiles.contactEmail,
    })
    .from(events)
    .innerJoin(users, eq(events.organiserId, users.id))
    .leftJoin(organiserProfiles, eq(organiserProfiles.userId, users.id))
    .where(whereClause)
    .orderBy(desc(events.createdAt))
    .limit(options.limit)
    .offset(calculateOffset(options.page, options.limit));

  return {
    total,
    rows: rawRows.map((row) => ({
      event: row.event,
      organiser: {
        id: row.organiserId,
        fullName: row.organiserFullName,
        organisationName: row.organisationName ?? null,
        logoUrl: row.logoUrl ?? null,
        contactEmail: row.contactEmail ?? null,
      },
    })),
  };
}

/** Bulk-cancels all confirmed reservations for an event inside an event-cancellation transaction. */
export async function cancelConfirmedReservationsForEvent(
  eventId: number,
  cancelledAt: Date,
  executor: DbExecutor,
): Promise<number> {
  const [result] = await executor
    .update(reservations)
    .set({ status: 'cancelled', cancelledAt })
    .where(and(eq(reservations.eventId, eventId), eq(reservations.status, 'confirmed')));
  return result.affectedRows ?? 0;
}
