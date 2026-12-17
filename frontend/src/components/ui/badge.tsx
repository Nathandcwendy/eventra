/**
 * shadcn/ui Badge primitive and domain-aware StatusBadge helper for events and reservations.
 */

import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import type { EventStatus, ReservationStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        accent: 'border-transparent bg-accent text-accent-foreground',
        outline: 'border-border text-foreground bg-transparent',
        destructive: 'border-transparent bg-destructive/15 text-destructive',
        success: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        warning: 'border-transparent bg-amber-500/15 text-amber-800 dark:text-amber-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

/** Pill badge primitive. */
export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const STATUS_STYLE_MAP: Record<
  EventStatus | ReservationStatus,
  { label: string; variant: NonNullable<BadgeProps['variant']> }
> = {
  draft: { label: 'Draft', variant: 'warning' },
  published: { label: 'Published', variant: 'success' },
  completed: { label: 'Completed', variant: 'accent' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  checked_in: { label: 'Checked In', variant: 'accent' },
};

/** Renders a semantic pill badge for any event or reservation status. */
export function StatusBadge({
  status,
  className,
}: {
  status: EventStatus | ReservationStatus;
  className?: string;
}) {
  const cfg = STATUS_STYLE_MAP[status];
  return (
    <Badge variant={cfg.variant} className={className}>
      {cfg.label}
    </Badge>
  );
}
