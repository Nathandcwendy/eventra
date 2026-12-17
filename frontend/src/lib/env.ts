/**
 * Validated frontend environment configuration.
 * Centralizes Vite env access so API base URLs are never hardcoded in components.
 */

import { z } from 'zod';

const frontendEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default('http://localhost:4000'),
});

/**
 * Parses Vite environment variables with safe local defaults.
 */
export const frontendEnv = frontendEnvSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL || undefined,
});
