/**
 * Admin repository computing platform-wide SQL aggregates for GET /api/v1/admin/overview.
 */

import { count, sql } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { categories, events, reservations, users } from '../db/schema.js';

export interface AdminOverviewMetrics {
  users: {
    total: number;
    attendees: number;
    organisers: number;
    admins: number;
  };
  events: {
    total: number;
    draft: number;
    publishedUpcoming: number;
    completed: number;
    cancelled: number;
  };
  reservations: {
    total: number;
    confirmed: number;
    checkedIn: number;
    cancelled: number;
    ticketsSold: number;
    grossRevenue: number;
  };
  categoriesTotal: number;
}

/** Runs aggregated SQL summary queries across users, events, reservations, and categories. */
export async function getAdminOverviewMetrics(): Promise<AdminOverviewMetrics> {
  const now = new Date();

  const [userStats, eventStats, reservationStats, categoryStats] = await Promise.all([
    db
      .select({
        total: count(),
        attendees: sql<number>`COALESCE(SUM(CASE WHEN ${users.role} = 'attendee' THEN 1 ELSE 0 END), 0)`,
        organisers: sql<number>`COALESCE(SUM(CASE WHEN ${users.role} = 'organiser' THEN 1 ELSE 0 END), 0)`,
        admins: sql<number>`COALESCE(SUM(CASE WHEN ${users.role} = 'admin' THEN 1 ELSE 0 END), 0)`,
      })
      .from(users),
    db
      .select({
        total: count(),
        draft: sql<number>`COALESCE(SUM(CASE WHEN ${events.status} = 'draft' THEN 1 ELSE 0 END), 0)`,
        publishedUpcoming: sql<number>`COALESCE(SUM(CASE WHEN ${events.status} = 'published' AND ${events.endTime} >= ${now} THEN 1 ELSE 0 END), 0)`,
        completed: sql<number>`COALESCE(SUM(CASE WHEN ${events.status} = 'completed' OR (${events.status} = 'published' AND ${events.endTime} < ${now}) THEN 1 ELSE 0 END), 0)`,
        cancelled: sql<number>`COALESCE(SUM(CASE WHEN ${events.status} = 'cancelled' THEN 1 ELSE 0 END), 0)`,
      })
      .from(events),
    db
      .select({
        total: count(),
        confirmed: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} = 'confirmed' THEN 1 ELSE 0 END), 0)`,
        checkedIn: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} = 'checked_in' THEN 1 ELSE 0 END), 0)`,
        cancelled: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} = 'cancelled' THEN 1 ELSE 0 END), 0)`,
        ticketsSold: sql<number>`COALESCE(SUM(CASE WHEN ${reservations.status} IN ('confirmed', 'checked_in') THEN ${reservations.quantity} ELSE 0 END), 0)`,
        grossRevenue: sql<string>`COALESCE(SUM(CASE WHEN ${reservations.status} IN ('confirmed', 'checked_in') THEN ${reservations.totalAmount} ELSE 0 END), 0)`,
      })
      .from(reservations),
    db.select({ total: count() }).from(categories),
  ]);

  const u = userStats[0];
  const e = eventStats[0];
  const r = reservationStats[0];
  const c = categoryStats[0];

  return {
    users: {
      total: Number(u?.total ?? 0),
      attendees: Number(u?.attendees ?? 0),
      organisers: Number(u?.organisers ?? 0),
      admins: Number(u?.admins ?? 0),
    },
    events: {
      total: Number(e?.total ?? 0),
      draft: Number(e?.draft ?? 0),
      publishedUpcoming: Number(e?.publishedUpcoming ?? 0),
      completed: Number(e?.completed ?? 0),
      cancelled: Number(e?.cancelled ?? 0),
    },
    reservations: {
      total: Number(r?.total ?? 0),
      confirmed: Number(r?.confirmed ?? 0),
      checkedIn: Number(r?.checkedIn ?? 0),
      cancelled: Number(r?.cancelled ?? 0),
      ticketsSold: Number(r?.ticketsSold ?? 0),
      grossRevenue: Number(r?.grossRevenue ?? 0),
    },
    categoriesTotal: Number(c?.total ?? 0),
  };
}
