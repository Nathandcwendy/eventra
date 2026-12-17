/**
 * Time-aware event status helpers implementing ADR-009.
 * Any published event whose end_time has passed is automatically exposed as
 * "completed" without requiring a background cron job.
 */

import type { EventStatus } from '../db/schema.js';

/**
 * Computes the effective public/business status of an event at the given instant.
 */
export function computeEffectiveEventStatus(
  storedStatus: EventStatus,
  endTime: Date,
  now: Date = new Date(),
): EventStatus {
  if (storedStatus === 'published' && endTime.getTime() < now.getTime()) {
    return 'completed';
  }
  return storedStatus;
}
