/**
 * Shared class-merging helper for shadcn/ui components plus display formatters
 * for currency, dates, and datetime-local inputs.
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merges conditional Tailwind classes cleanly without style conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Formats numeric ticket prices cleanly, displaying "Free" when amount is 0. */
export function formatPrice(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return 'TBA';
  }
  if (amount === 0) {
    return 'Free';
  }
  return formatCurrency(amount);
}

/** Formats monetary totals (e.g., revenue) always as currency, including $0. */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Formats a price range (min..max) for event discovery cards. */
export function formatPriceRange(minPrice: number | null, maxPrice: number | null): string {
  if (minPrice === null) {
    return 'Tickets TBA';
  }
  if (maxPrice === null || minPrice === maxPrice) {
    return formatPrice(minPrice);
  }
  return `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;
}

/** Formats an ISO date string into a readable date and time (e.g., "Sat, May 16, 2027 · 6:00 PM"). */
export function formatEventDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const datePart = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
  return `${datePart} · ${timePart}`;
}

/** Formats an ISO string into a short date for badges/tables. */
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/** Converts an ISO timestamp into a value suitable for `<input type="datetime-local" />`. */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
