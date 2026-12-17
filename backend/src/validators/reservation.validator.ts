/**
 * Zod validation schemas for ticket reservations, attendee listing, and check-in.
 */

import { z } from 'zod';
import { RESERVATION_STATUSES } from '../db/schema.js';
import { paginationQuerySchema, positiveIntParam } from './common.validator.js';

export const createReservationBodySchema = z.object({
  ticketTypeId: positiveIntParam,
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number')
    .min(1, 'Minimum 1 ticket per reservation')
    .max(10, 'Maximum 10 tickets per reservation'),
});

export const listMyReservationsQuerySchema = paginationQuerySchema.extend({
  timeframe: z.enum(['upcoming', 'past', 'all']).default('all'),
  status: z.enum(RESERVATION_STATUSES).optional(),
});

export const listEventReservationsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(RESERVATION_STATUSES).optional(),
  ticketTypeId: positiveIntParam.optional(),
  q: z.string().trim().max(120).optional(),
});

export const checkInParamsSchema = z.object({
  eventId: positiveIntParam,
  reservationId: positiveIntParam,
});

export type CreateReservationBody = z.infer<typeof createReservationBodySchema>;
export type ListMyReservationsQuery = z.infer<typeof listMyReservationsQuerySchema>;
export type ListEventReservationsQuery = z.infer<typeof listEventReservationsQuerySchema>;
