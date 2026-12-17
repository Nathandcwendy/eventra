/**
 * Reservation repository isolating MySQL queries against `reservations` and
 * relational joins with `events`, `ticket_types`, and `users`.
 */

import { and, count, desc, eq, gte, lt, or, sql, type SQL } from 'drizzle-orm';
import { db, type Database } from '../db/connection.js';
import {
  events,
  reservations,
  ticketTypes,
  users,
  type EventStatus,
  type NewReservation,
  type Reservation,
  type ReservationStatus,
} from '../db/schema.js';
import { calculateOffset } from '../utils/pagination.js';

type DbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export interface ReservationDetailRow {
  reservation: Reservation;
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
  };
  ticketType: {
    id: number;
    name: string;
    price: string;
  };
}

export interface EventReservationsSummary {
  totalReservations: number;
  confirmedCount: number;
  checkedInCount: number;
  cancelledCount: number;
  ticketsSold: number;
  totalRevenue: number;
}

/** Finds a raw reservation row by ID. */
export async function findReservationById(
  id: number,
  executor: DbExecutor = db,
): Promise<Reservation | null> {
  const rows = await executor.select().from(reservations).where(eq(reservations.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Locks and returns a reservation row inside an active InnoDB transaction. */
export async function lockReservationById(
  id: number,
  executor: DbExecutor,
): Promise<Reservation | null> {
  const rows = await executor
    .select()
    .from(reservations)
    .where(eq(reservations.id, id))
    .for('update')
    .limit(1);
  return rows[0] ?? null;
}

/** Inserts a reservation row inside the current transaction and returns its ID. */
export async function createReservation(
  data: NewReservation,
  executor: DbExecutor,
): Promise<number> {
  const [result] = await executor.insert(reservations).values(data);
  return Number(result.insertId);
}

/** Updates reservation fields (status, cancelledAt, checkedInAt). */
export async function updateReservationById(
  id: number,
  updates: Partial<{
    status: ReservationStatus;
    cancelledAt: Date | null;
    checkedInAt: Date | null;
  }>,
  executor: DbExecutor = db,
): Promise<void> {
  await executor.update(reservations).set(updates).where(eq(reservations.id, id));
}

/** Finds a single hydrated reservation joined with attendee, event, and ticket tier. */
export async function findHydratedReservationById(
  id: number,
): Promise<ReservationDetailRow | null> {
  const rows = await db
    .select({
      reservation: reservations,
      attendeeId: users.id,
      attendeeFullName: users.fullName,
      attendeeEmail: users.email,
      eventId: events.id,
      eventOrganiserId: events.organiserId,
      eventTitle: events.title,
      eventSlug: events.slug,
      eventVenueName: events.venueName,
      eventCity: events.city,
      eventStartTime: events.startTime,
      eventEndTime: events.endTime,
      eventBannerImageUrl: events.bannerImageUrl,
      eventStatus: events.status,
      ticketTypeId: ticketTypes.id,
      ticketTypeName: ticketTypes.name,
      ticketTypePrice: ticketTypes.price,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(events, eq(reservations.eventId, events.id))
    .innerJoin(ticketTypes, eq(reservations.ticketTypeId, ticketTypes.id))
    .where(eq(reservations.id, id))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return mapJoinedRow(row);
}

/** Queries an attendee's booking history with timeframe, status, and pagination. */
export async function queryUserReservations(options: {
  userId: number;
  timeframe: 'upcoming' | 'past' | 'all';
  status?: ReservationStatus;
  page: number;
  limit: number;
}): Promise<{ rows: ReservationDetailRow[]; total: number }> {
  const now = new Date();
  const conditions: SQL[] = [eq(reservations.userId, options.userId)];

  if (options.status) {
    conditions.push(eq(reservations.status, options.status));
  }

  if (options.timeframe === 'upcoming') {
    conditions.push(gte(events.endTime, now));
  } else if (options.timeframe === 'past') {
    conditions.push(lt(events.endTime, now));
  }

  const whereClause = and(...conditions);

  const countRows = await db
    .select({ total: count() })
    .from(reservations)
    .innerJoin(events, eq(reservations.eventId, events.id))
    .where(whereClause);
  const total = Number(countRows[0]?.total ?? 0);

  if (total === 0) {
    return { rows: [], total: 0 };
  }

  const rawRows = await db
    .select({
      reservation: reservations,
      attendeeId: users.id,
      attendeeFullName: users.fullName,
      attendeeEmail: users.email,
      eventId: events.id,
      eventOrganiserId: events.organiserId,
      eventTitle: events.title,
      eventSlug: events.slug,
      eventVenueName: events.venueName,
      eventCity: events.city,
      eventStartTime: events.startTime,
      eventEndTime: events.endTime,
      eventBannerImageUrl: events.bannerImageUrl,
      eventStatus: events.status,
      ticketTypeId: ticketTypes.id,
      ticketTypeName: ticketTypes.name,
      ticketTypePrice: ticketTypes.price,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(events, eq(reservations.eventId, events.id))
    .innerJoin(ticketTypes, eq(reservations.ticketTypeId, ticketTypes.id))
    .where(whereClause)
    .orderBy(desc(reservations.createdAt))
    .limit(options.limit)
    .offset(calculateOffset(options.page, options.limit));

  return {
    total,
    rows: rawRows.map(mapJoinedRow),
  };
}

/** Queries an event's attendee reservations with filtering, pagination, and aggregates. */
export async function queryEventReservations(options: {
  eventId: number;
  status?: ReservationStatus;
  ticketTypeId?: number;
  q?: string;
  page: number;
  limit: number;
}): Promise<{
  rows: ReservationDetailRow[];
  total: number;
  summary: EventReservationsSummary;
}> {
  const conditions: SQL[] = [eq(reservations.eventId, options.eventId)];

  if (options.status) {
    conditions.push(eq(reservations.status, options.status));
  }

  if (options.ticketTypeId) {
    conditions.push(eq(reservations.ticketTypeId, options.ticketTypeId));
  }

  if (options.q) {
    const pattern = `%${options.q}%`;
    const searchCondition = or(
      sql`LOWER(${users.fullName}) LIKE LOWER(${pattern})`,
      sql`LOWER(${users.email}) LIKE LOWER(${pattern})`,
      sql`LOWER(${reservations.bookingReference}) LIKE LOWER(${pattern})`,
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  const whereClause = and(...conditions);

  const [countRows, summaryRows] = await Promise.all([
    db
      .select({ total: count() })
      .from(reservations)
      .innerJoin(users, eq(reservations.userId, users.id))
      .where(whereClause),
    db
      .select({
        totalReservations: count(),
        confirmedCount: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} = 'confirmed' THEN 1 ELSE 0 END), 0)`,
        checkedInCount: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} = 'checked_in' THEN 1 ELSE 0 END), 0)`,
        cancelledCount: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} = 'cancelled' THEN 1 ELSE 0 END), 0)`,
        ticketsSold: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} IN ('confirmed', 'checked_in') THEN ${reservations.quantity} ELSE 0 END), 0)`,
        totalRevenue: sql<string>`COALESCE(SUM(CASE WHEN ${reservations.status} IN ('confirmed', 'checked_in') THEN ${reservations.totalAmount} ELSE 0 END), 0)`,
      })
      .from(reservations)
      .where(eq(reservations.eventId, options.eventId)),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const rawSummary = summaryRows[0];
  const summary: EventReservationsSummary = {
    totalReservations: Number(rawSummary?.totalReservations ?? 0),
    confirmedCount: Number(rawSummary?.confirmedCount ?? 0),
    checkedInCount: Number(rawSummary?.checkedInCount ?? 0),
    cancelledCount: Number(rawSummary?.cancelledCount ?? 0),
    ticketsSold: Number(rawSummary?.ticketsSold ?? 0),
    totalRevenue: Number(rawSummary?.totalRevenue ?? 0),
  };

  if (total === 0) {
    return { rows: [], total: 0, summary };
  }

  const rawRows = await db
    .select({
      reservation: reservations,
      attendeeId: users.id,
      attendeeFullName: users.fullName,
      attendeeEmail: users.email,
      eventId: events.id,
      eventOrganiserId: events.organiserId,
      eventTitle: events.title,
      eventSlug: events.slug,
      eventVenueName: events.venueName,
      eventCity: events.city,
      eventStartTime: events.startTime,
      eventEndTime: events.endTime,
      eventBannerImageUrl: events.bannerImageUrl,
      eventStatus: events.status,
      ticketTypeId: ticketTypes.id,
      ticketTypeName: ticketTypes.name,
      ticketTypePrice: ticketTypes.price,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(events, eq(reservations.eventId, events.id))
    .innerJoin(ticketTypes, eq(reservations.ticketTypeId, ticketTypes.id))
    .where(whereClause)
    .orderBy(desc(reservations.createdAt))
    .limit(options.limit)
    .offset(calculateOffset(options.page, options.limit));

  return {
    total,
    summary,
    rows: rawRows.map(mapJoinedRow),
  };
}

function mapJoinedRow(row: {
  reservation: Reservation;
  attendeeId: number;
  attendeeFullName: string;
  attendeeEmail: string;
  eventId: number;
  eventOrganiserId: number;
  eventTitle: string;
  eventSlug: string;
  eventVenueName: string;
  eventCity: string;
  eventStartTime: Date;
  eventEndTime: Date;
  eventBannerImageUrl: string | null;
  eventStatus: EventStatus;
  ticketTypeId: number;
  ticketTypeName: string;
  ticketTypePrice: string;
}): ReservationDetailRow {
  return {
    reservation: row.reservation,
    attendee: {
      id: row.attendeeId,
      fullName: row.attendeeFullName,
      email: row.attendeeEmail,
    },
    event: {
      id: row.eventId,
      organiserId: row.eventOrganiserId,
      title: row.eventTitle,
      slug: row.eventSlug,
      venueName: row.eventVenueName,
      city: row.eventCity,
      startTime: row.eventStartTime,
      endTime: row.eventEndTime,
      bannerImageUrl: row.eventBannerImageUrl,
      status: row.eventStatus,
    },
    ticketType: {
      id: row.ticketTypeId,
      name: row.ticketTypeName,
      price: row.ticketTypePrice,
    },
  };
}
