/**
 * Shared Zod validation helpers for numeric ID params, URLs, and pagination queries.
 */

import { z } from 'zod';

/** Parses positive integer route params (e.g., :id, :eventId). */
export const positiveIntParam = z.coerce
  .number()
  .int('ID must be an integer')
  .positive('ID must be a positive number');

/** Standard single `:id` route param schema. */
export const idParamSchema = z.object({
  id: positiveIntParam,
});

/** Standard page-based pagination query parameters (ADR-016). */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

/** Optional HTTPS/HTTP image or website URL accepting empty string as null. */
export const optionalHttpUrlSchema = z
  .union([
    z
      .string()
      .trim()
      .max(500, 'URL must be at most 500 characters')
      .url('Must be a valid URL')
      .refine((value) => /^https?:\/\//i.test(value), 'URL must start with http:// or https://'),
    z.literal(''),
    z.null(),
  ])
  .transform((value) => (value === '' ? null : value))
  .optional();
