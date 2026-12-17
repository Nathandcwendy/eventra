/**
 * Zod validation schemas for event ticket tier CRUD endpoints.
 */

import { z } from 'zod';
import { positiveIntParam } from './common.validator.js';

export const eventIdParamSchema = z.object({
  eventId: positiveIntParam,
});

export const ticketTypeParamsSchema = z.object({
  eventId: positiveIntParam,
  ticketTypeId: positiveIntParam,
});

export const createTicketTypeBodySchema = z.object({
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

export const updateTicketTypeBodySchema = createTicketTypeBodySchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export type CreateTicketTypeBody = z.infer<typeof createTicketTypeBodySchema>;
export type UpdateTicketTypeBody = z.infer<typeof updateTicketTypeBodySchema>;
