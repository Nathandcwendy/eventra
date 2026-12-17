/**
 * Drizzle ORM MySQL schema definition for Eventra (Gate 3 — ADR-012, ADR-013, ADR-014).
 * Defines all 7 normalised tables, primary/foreign keys, CHECK constraints, indexes,
 * relational mappings, and inferred TypeScript types.
 */

import { relations, sql } from 'drizzle-orm';
import {
  bigint,
  check,
  datetime,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

export const USER_ROLES = ['attendee', 'organiser', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'completed'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const RESERVATION_STATUSES = ['confirmed', 'cancelled', 'checked_in'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

/**
 * Core accounts table for attendees, organisers, and seeded admins.
 */
export const users = mysqlTable(
  'users',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    fullName: varchar('full_name', { length: 120 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: mysqlEnum('role', USER_ROLES).notNull().default('attendee'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_users_email').on(table.email),
    index('idx_users_role').on(table.role),
  ],
);

/**
 * 1:1 organiser profile metadata linked to a user with the organiser role.
 */
export const organiserProfiles = mysqlTable(
  'organiser_profiles',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organisationName: varchar('organisation_name', { length: 150 }).notNull(),
    bio: text('bio'),
    websiteUrl: varchar('website_url', { length: 500 }),
    contactEmail: varchar('contact_email', { length: 255 }),
    logoUrl: varchar('logo_url', { length: 500 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [uniqueIndex('uq_organiser_profiles_user_id').on(table.userId)],
);

/**
 * Admin-managed event categories (pre-seeded via db:seed).
 */
export const categories = mysqlTable(
  'categories',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    name: varchar('name', { length: 80 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    description: varchar('description', { length: 255 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_categories_name').on(table.name),
    uniqueIndex('uq_categories_slug').on(table.slug),
  ],
);

/**
 * Events created and managed by organisers (1:N from users).
 */
export const events = mysqlTable(
  'events',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    organiserId: bigint('organiser_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    title: varchar('title', { length: 180 }).notNull(),
    slug: varchar('slug', { length: 220 }).notNull(),
    description: text('description').notNull(),
    venueName: varchar('venue_name', { length: 180 }).notNull(),
    venueAddress: varchar('venue_address', { length: 255 }).notNull(),
    city: varchar('city', { length: 100 }).notNull(),
    startTime: datetime('start_time').notNull(),
    endTime: datetime('end_time').notNull(),
    bannerImageUrl: varchar('banner_image_url', { length: 500 }),
    status: mysqlEnum('status', EVENT_STATUSES).notNull().default('draft'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_events_slug').on(table.slug),
    index('idx_events_organiser_id').on(table.organiserId),
    index('idx_events_status_start_time').on(table.status, table.startTime),
    index('idx_events_city').on(table.city),
    check('chk_events_time_order', sql`${table.endTime} > ${table.startTime}`),
  ],
);

/**
 * M:N join table associating events with one or more categories.
 */
export const eventCategories = mysqlTable(
  'event_categories',
  {
    eventId: bigint('event_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    categoryId: bigint('category_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ name: 'pk_event_categories', columns: [table.eventId, table.categoryId] }),
    index('idx_event_categories_category_id').on(table.categoryId),
  ],
);

/**
 * Ticket tiers configured per event (1:N from events) with inventory tracking.
 */
export const ticketTypes = mysqlTable(
  'ticket_types',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    eventId: bigint('event_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 100 }).notNull(),
    description: varchar('description', { length: 255 }),
    price: decimal('price', { precision: 10, scale: 2 }).notNull().default('0.00'),
    totalQuantity: int('total_quantity', { unsigned: true }).notNull(),
    availableQuantity: int('available_quantity', { unsigned: true }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_ticket_types_event_name').on(table.eventId, table.name),
    index('idx_ticket_types_event_id').on(table.eventId),
    index('idx_ticket_types_price').on(table.price),
    check('chk_ticket_types_price', sql`${table.price} >= 0`),
    check('chk_ticket_types_total_qty', sql`${table.totalQuantity} >= 1`),
    check(
      'chk_ticket_types_avail_lte_total',
      sql`${table.availableQuantity} <= ${table.totalQuantity}`,
    ),
  ],
);

/**
 * Ticket reservations made by attendees (1:N from users, events, and ticket_types).
 * Snapshots unit_price and total_amount at booking time so later price edits never mutate history.
 */
export const reservations = mysqlTable(
  'reservations',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    bookingReference: varchar('booking_reference', { length: 20 }).notNull(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    eventId: bigint('event_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => events.id, { onDelete: 'restrict' }),
    ticketTypeId: bigint('ticket_type_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => ticketTypes.id, { onDelete: 'restrict' }),
    quantity: int('quantity', { unsigned: true }).notNull(),
    unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(),
    totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull(),
    status: mysqlEnum('status', RESERVATION_STATUSES).notNull().default('confirmed'),
    cancelledAt: datetime('cancelled_at'),
    checkedInAt: datetime('checked_in_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_reservations_booking_reference').on(table.bookingReference),
    index('idx_reservations_user_id_created_at').on(table.userId, table.createdAt),
    index('idx_reservations_event_id_status').on(table.eventId, table.status),
    index('idx_reservations_ticket_type_id').on(table.ticketTypeId),
    check('chk_reservations_qty_range', sql`${table.quantity} BETWEEN 1 AND 10`),
    check('chk_reservations_unit_price', sql`${table.unitPrice} >= 0`),
    check('chk_reservations_total_amount', sql`${table.totalAmount} >= 0`),
  ],
);

// --- Drizzle Relational Metadata (enables typed relational queries alongside SQL joins) ---

export const usersRelations = relations(users, ({ one, many }) => ({
  organiserProfile: one(organiserProfiles, {
    fields: [users.id],
    references: [organiserProfiles.userId],
  }),
  organisedEvents: many(events),
  reservations: many(reservations),
}));

export const organiserProfilesRelations = relations(organiserProfiles, ({ one }) => ({
  user: one(users, {
    fields: [organiserProfiles.userId],
    references: [users.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  eventCategories: many(eventCategories),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  organiser: one(users, {
    fields: [events.organiserId],
    references: [users.id],
  }),
  eventCategories: many(eventCategories),
  ticketTypes: many(ticketTypes),
  reservations: many(reservations),
}));

export const eventCategoriesRelations = relations(eventCategories, ({ one }) => ({
  event: one(events, {
    fields: [eventCategories.eventId],
    references: [events.id],
  }),
  category: one(categories, {
    fields: [eventCategories.categoryId],
    references: [categories.id],
  }),
}));

export const ticketTypesRelations = relations(ticketTypes, ({ one, many }) => ({
  event: one(events, {
    fields: [ticketTypes.eventId],
    references: [events.id],
  }),
  reservations: many(reservations),
}));

export const reservationsRelations = relations(reservations, ({ one }) => ({
  user: one(users, {
    fields: [reservations.userId],
    references: [users.id],
  }),
  event: one(events, {
    fields: [reservations.eventId],
    references: [events.id],
  }),
  ticketType: one(ticketTypes, {
    fields: [reservations.ticketTypeId],
    references: [ticketTypes.id],
  }),
}));

// --- Exported Row & Insert Types ---

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type OrganiserProfile = typeof organiserProfiles.$inferSelect;
export type NewOrganiserProfile = typeof organiserProfiles.$inferInsert;

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

export type EventCategory = typeof eventCategories.$inferSelect;
export type NewEventCategory = typeof eventCategories.$inferInsert;

export type TicketType = typeof ticketTypes.$inferSelect;
export type NewTicketType = typeof ticketTypes.$inferInsert;

export type Reservation = typeof reservations.$inferSelect;
export type NewReservation = typeof reservations.$inferInsert;
