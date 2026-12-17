/**
 * Ticket types repository isolating MySQL queries against `ticket_types`.
 * Supports transactional row locking (SELECT ... FOR UPDATE) for capacity edits and reservations.
 */

import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import { db, type Database } from '../db/connection.js';
import { reservations, ticketTypes, type NewTicketType, type TicketType } from '../db/schema.js';

type DbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

/** Lists all ticket tiers belonging to an event ordered by price ascending. */
export async function listTicketTypesByEventId(
  eventId: number,
  executor: DbExecutor = db,
): Promise<TicketType[]> {
  return executor
    .select()
    .from(ticketTypes)
    .where(eq(ticketTypes.eventId, eventId))
    .orderBy(asc(ticketTypes.price), asc(ticketTypes.id));
}

/** Finds a single ticket type by ID. */
export async function findTicketTypeById(
  id: number,
  executor: DbExecutor = db,
): Promise<TicketType | null> {
  const rows = await executor.select().from(ticketTypes).where(eq(ticketTypes.id, id)).limit(1);
  return rows[0] ?? null;
}

/**
 * Locks and returns a ticket type row inside an active InnoDB transaction
 * to serialize concurrent bookings and capacity updates.
 */
export async function lockTicketTypeById(
  id: number,
  executor: DbExecutor,
): Promise<TicketType | null> {
  const rows = await executor
    .select()
    .from(ticketTypes)
    .where(eq(ticketTypes.id, id))
    .for('update')
    .limit(1);
  return rows[0] ?? null;
}

/** Finds a ticket tier by eventId and case-insensitive name (for duplicate guard). */
export async function findTicketTypeByEventAndName(
  eventId: number,
  name: string,
  executor: DbExecutor = db,
): Promise<TicketType | null> {
  const rows = await executor
    .select()
    .from(ticketTypes)
    .where(and(eq(ticketTypes.eventId, eventId), sql`LOWER(${ticketTypes.name}) = LOWER(${name})`))
    .limit(1);
  return rows[0] ?? null;
}

/** Inserts one or more ticket tiers for an event. */
export async function createTicketTypes(
  rows: NewTicketType[],
  executor: DbExecutor = db,
): Promise<void> {
  if (rows.length === 0) {
    return;
  }
  await executor.insert(ticketTypes).values(rows);
}

/** Inserts a single ticket tier and returns the persisted row. */
export async function createTicketType(
  data: NewTicketType,
  executor: DbExecutor = db,
): Promise<TicketType> {
  const [result] = await executor.insert(ticketTypes).values(data);
  const created = await findTicketTypeById(Number(result.insertId), executor);
  if (!created) {
    throw new Error('Failed to load newly created ticket type');
  }
  return created;
}

/** Updates fields on a ticket tier by ID. */
export async function updateTicketTypeById(
  id: number,
  updates: Partial<{
    name: string;
    description: string | null;
    price: string;
    totalQuantity: number;
    availableQuantity: number;
  }>,
  executor: DbExecutor = db,
): Promise<TicketType | null> {
  await executor.update(ticketTypes).set(updates).where(eq(ticketTypes.id, id));
  return findTicketTypeById(id, executor);
}

/** Counts reservations linked to a ticket tier (guards hard deletion). */
export async function countReservationsByTicketTypeId(
  ticketTypeId: number,
  executor: DbExecutor = db,
): Promise<number> {
  const rows = await executor
    .select({ total: count() })
    .from(reservations)
    .where(eq(reservations.ticketTypeId, ticketTypeId));
  return Number(rows[0]?.total ?? 0);
}

/** Counts how many ticket tiers an event currently has. */
export async function countTicketTypesByEventId(
  eventId: number,
  executor: DbExecutor = db,
): Promise<number> {
  const rows = await executor
    .select({ total: count() })
    .from(ticketTypes)
    .where(eq(ticketTypes.eventId, eventId));
  return Number(rows[0]?.total ?? 0);
}

/** Deletes a ticket tier by ID. */
export async function deleteTicketTypeById(id: number, executor: DbExecutor = db): Promise<void> {
  await executor.delete(ticketTypes).where(eq(ticketTypes.id, id));
}

/** Aggregates min/max price and total/available seats per event ID in one query. */
export async function getTicketSummariesByEventIds(eventIds: number[]): Promise<
  Map<
    number,
    {
      minPrice: number | null;
      maxPrice: number | null;
      totalCapacity: number;
      totalAvailable: number;
      tierCount: number;
    }
  >
> {
  const map = new Map<
    number,
    {
      minPrice: number | null;
      maxPrice: number | null;
      totalCapacity: number;
      totalAvailable: number;
      tierCount: number;
    }
  >();

  if (eventIds.length === 0) {
    return map;
  }

  const rows = await db
    .select({
      eventId: ticketTypes.eventId,
      minPrice: sql<string | null>`MIN(${ticketTypes.price})`,
      maxPrice: sql<string | null>`MAX(${ticketTypes.price})`,
      totalCapacity: sql<number>`COALESCE(SUM(${ticketTypes.totalQuantity}), 0)`,
      totalAvailable: sql<number>`COALESCE(SUM(${ticketTypes.availableQuantity}), 0)`,
      tierCount: count(ticketTypes.id),
    })
    .from(ticketTypes)
    .where(inArray(ticketTypes.eventId, eventIds))
    .groupBy(ticketTypes.eventId);

  for (const row of rows) {
    map.set(row.eventId, {
      minPrice: row.minPrice !== null ? Number(row.minPrice) : null,
      maxPrice: row.maxPrice !== null ? Number(row.maxPrice) : null,
      totalCapacity: Number(row.totalCapacity),
      totalAvailable: Number(row.totalAvailable),
      tierCount: Number(row.tierCount),
    });
  }

  return map;
}
