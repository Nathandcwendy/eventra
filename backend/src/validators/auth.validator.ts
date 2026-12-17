/**
 * Zod schemas validating authentication and account profile requests.
 * Public signup strictly allows only "attendee" or "organiser" (never "admin", per ADR-008).
 */

import { z } from 'zod';

export const registerBodySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  role: z.enum(['attendee', 'organiser']).default('attendee'),
  organisationName: z.string().trim().min(2).max(150).optional(),
});

export const loginBodySchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateMeBodySchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(100)
      .optional(),
  })
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    message: 'Current password is required to set a new password',
    path: ['currentPassword'],
  })
  .refine((data) => Boolean(data.fullName || data.newPassword), {
    message: 'Provide at least fullName or newPassword to update',
  });

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type UpdateMeBody = z.infer<typeof updateMeBodySchema>;
