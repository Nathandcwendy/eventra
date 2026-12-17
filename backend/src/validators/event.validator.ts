/**
 * Zod validation schemas for event discovery, organiser listing, CRUD, and status transitions.
 */

import { z } from 'zod';
import { EVENT_STATUSES } from '../db/schema.js';
import {
  optionalHttpUrlSchema,
  paginationQuerySchema,
  positiveIntParam,
} from './common.validator.js';

const isoDateSchema = z.coerce.date({
  invalid_type_error: 'Must be a valid ISO date/time string',
});

export const initialTicketTypeSchema = z.object({
  name: z.string().trim().min(2, 'Ticket name must be at least 2 characters').max(100),
  description: z
    .union([z.string().trim().max(255), z.literal(''), z.null()])
    .transform((value) => (value === '' ? null : value))
    .optional(),
  price: z.coerce
    .number()
    .min(0, 'Price cannot be negative')
    .max(99999999.99, 'Price exceeds maximum allowed value'),
  totalQuantity: z.coerce
    .number()
    .int('Quantity must be a whole number')
    .min(1, 'Total quantity must be at least 1')
    .max(1000000),
});

export const createEventBodySchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(180),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(10000),
    venueName: z.string().trim().min(2, 'Venue name is required').max(180),
    venueAddress: z.string().trim().min(3, 'Venue address is required').max(255),
    city: z.string().trim().min(2, 'City is required').max(100),
    startTime: isoDateSchema,
    endTime: isoDateSchema,
    bannerImageUrl: optionalHttpUrlSchema,
    categoryIds: z
      .array(positiveIntParam)
      .min(1, 'Select at least one category')
      .max(5, 'An event can belong to at most 5 categories')
      .transform((ids) => Array.from(new Set(ids))),
    ticketTypes: z.array(initialTicketTypeSchema).max(20).optional(),
  })
  .refine((data) => data.endTime.getTime() > data.startTime.getTime(), {
    message: 'endTime must be after startTime',
    path: ['endTime'],
  });

export const updateEventBodySchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    description: z.string().trim().min(10).max(10000).optional(),
    venueName: z.string().trim().min(2).max(180).optional(),
    venueAddress: z.string().trim().min(3).max(255).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    startTime: isoDateSchema.optional(),
    endTime: isoDateSchema.optional(),
    bannerImageUrl: optionalHttpUrlSchema,
    categoryIds: z
      .array(positiveIntParam)
      .min(1, 'Select at least one category')
      .max(5, 'An event can belong to at most 5 categories')
      .transform((ids) => Array.from(new Set(ids)))
      .optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export const updateEventStatusBodySchema = z.object({
  status: z.enum(EVENT_STATUSES),
});

export const listPublicEventsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  dateFrom: isoDateSchema.optional(),
  dateTo: isoDateSchema.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  timeframe: z.enum(['upcoming', 'past', 'all']).default('upcoming'),
  sort: z.enum(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'newest']).default('date_asc'),
});

export const listMyEventsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
});

export type CreateEventBody = z.infer<typeof createEventBodySchema>;
export type UpdateEventBody = z.infer<typeof updateEventBodySchema>;
export type UpdateEventStatusBody = z.infer<typeof updateEventStatusBodySchema>;
export type ListPublicEventsQuery = z.infer<typeof listPublicEventsQuerySchema>;
export type ListMyEventsQuery = z.infer<typeof listMyEventsQuerySchema>;
