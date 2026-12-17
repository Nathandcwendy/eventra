/**
 * Shared UI state & media primitives: Skeleton, EmptyState, ErrorAlert, SuccessAlert,
 * PaginationBar, and EventBanner (graceful fallback when no banner image URL is set).
 */

import { AlertCircle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';
import type { PaginationMeta } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from './button';

/** Animated loading placeholder block. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('animate-pulse rounded-md bg-muted-foreground/15', className)} {...props} />
  );
}

/** Accessible inline error alert with optional retry CTA. */
export function ErrorAlert({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/** Accessible inline confirmation banner. */
export function SuccessAlert({ message, className }: { message: string; className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-300',
        className,
      )}
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

/** Empty/no-results card with icon, heading, description, and optional action button. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        {icon ?? <CalendarDays className="size-6" />}
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Page-based pagination controls aligned with ADR-016 meta shape. */
export function PaginationBar({
  meta,
  onPageChange,
}: {
  meta?: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  if (!meta || meta.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4"
    >
      <p className="text-sm text-muted-foreground">
        Page <span className="font-medium text-foreground">{meta.page}</span> of{' '}
        <span className="font-medium text-foreground">{meta.totalPages}</span> ({meta.total}{' '}
        {meta.total === 1 ? 'item' : 'items'})
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}

/**
 * Renders an event banner image or a clean theme-aware fallback gradient if missing or broken.
 */
export function EventBanner({
  src,
  alt,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-primary/85 via-chart-2/75 to-chart-3/85 text-primary-foreground',
          className,
        )}
      >
        <div className="flex flex-col items-center gap-1.5 px-4 text-center">
          <CalendarDays className="size-8 opacity-90" />
          <span className="line-clamp-1 text-xs font-medium tracking-wide uppercase opacity-90">
            {alt}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
      loading="lazy"
    />
  );
}
