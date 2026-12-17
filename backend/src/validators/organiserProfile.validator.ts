/**
 * Zod schemas for creating and updating organiser profiles.
 */

import { z } from 'zod';
import { optionalHttpUrlSchema } from './common.validator.js';

export const upsertOrganiserProfileBodySchema = z.object({
  organisationName: z
    .string()
    .trim()
    .min(2, 'Organisation name must be at least 2 characters')
    .max(150),
  bio: z
    .union([z.string().trim().max(2000), z.literal(''), z.null()])
    .transform((value) => (value === '' ? null : value))
    .optional(),
  websiteUrl: optionalHttpUrlSchema,
  contactEmail: z
    .union([z.string().trim().email('Invalid contact email').max(255), z.literal(''), z.null()])
    .transform((value) => (value === '' ? null : value))
    .optional(),
  logoUrl: optionalHttpUrlSchema,
});

export type UpsertOrganiserProfileBody = z.infer<typeof upsertOrganiserProfileBodySchema>;
