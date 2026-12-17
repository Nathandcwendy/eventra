/**
 * URL slug generation helpers for categories and events.
 */

import crypto from 'node:crypto';

/**
 * Converts free text into a clean kebab-case URL slug.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

/**
 * Generates an event slug with a short random suffix so identically titled events
 * never collide on the UNIQUE events.slug constraint.
 */
export function generateUniqueEventSlug(title: string): string {
  const base = slugify(title) || 'event';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base.slice(0, 200)}-${suffix}`;
}
