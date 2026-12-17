/**
 * Zod schemas for admin category creation and updates.
 */

import { z } from 'zod';

export const createCategoryBodySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(80),
  description: z
    .union([z.string().trim().max(255), z.literal(''), z.null()])
    .transform((value) => (value === '' ? null : value))
    .optional(),
});

export const updateCategoryBodySchema = createCategoryBodySchema
  .partial()
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'Provide name or description to update',
  });

export type CreateCategoryBody = z.infer<typeof createCategoryBodySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategoryBodySchema>;
