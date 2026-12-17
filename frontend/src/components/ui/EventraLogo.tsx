/**
 * Bespoke Eventra brand mark and horizontal logo lockup components.
 * Uses React useId() so multiple icon instances on the same page (navbar, footer,
 * auth cards) always have isolated SVG gradient and mask IDs.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface EventraIconProps extends React.SVGProps<SVGSVGElement> {
  /** Accessible label for standalone icon usage; omit when paired with visible "Eventra" text. */
  label?: string;
}

/**
 * Geometric terracotta Eventra emblem: notched ticket silhouette with "E" monogram,
 * perforation dots, and live-event 4-point spark.
 */
export function EventraIcon({ className, label, ...props }: EventraIconProps) {
  const uid = React.useId().replace(/:/g, '');
  const gradId = `eventra-bg-${uid}`;
  const maskId = `eventra-cut-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('size-8 shrink-0', className)}
      {...props}
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EE7446" />
          <stop offset="55%" stopColor="#DF6135" />
          <stop offset="100%" stopColor="#C64B21" />
        </linearGradient>
        <mask id={maskId}>
          <rect width="48" height="48" fill="white" />
          <rect x="14.2" y="17.2" width="3" height="13.6" rx="1.2" fill="black" />
          <rect x="14.2" y="17.2" width="9.2" height="2.8" rx="1.2" fill="black" />
          <rect x="14.2" y="22.6" width="7.8" height="2.8" rx="1.2" fill="black" />
          <rect x="14.2" y="28" width="9.2" height="2.8" rx="1.2" fill="black" />
          <circle cx="26.2" cy="17.4" r="1.15" fill="black" />
          <circle cx="26.2" cy="24" r="1.15" fill="black" />
          <circle cx="26.2" cy="30.6" r="1.15" fill="black" />
          <path
            d="M31.6 20.1C31.9 22.4 33.2 23.7 35.5 24C33.2 24.3 31.9 25.6 31.6 27.9C31.3 25.6 30 24.3 27.7 24C30 23.7 31.3 22.4 31.6 20.1Z"
            fill="black"
          />
        </mask>
      </defs>

      <rect x="2" y="2" width="44" height="44" rx="12" fill={`url(#${gradId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="43"
        height="43"
        rx="11.5"
        stroke="white"
        strokeOpacity="0.2"
        strokeWidth="1"
      />
      <path
        d="M12.5 12H35.5C37.433 12 39 13.567 39 15.5V20.6C37.2327 20.6 35.8 22.1222 35.8 24C35.8 25.8778 37.2327 27.4 39 27.4V32.5C39 34.433 37.433 36 35.5 36H12.5C10.567 36 9 34.433 9 32.5V27.4C10.7673 27.4 12.2 25.8778 12.2 24C12.2 22.1222 10.7673 20.6 9 20.6V15.5C9 13.567 10.567 12 12.5 12Z"
        fill="white"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

/**
 * Horizontal Eventra brand lockup combining the geometric mark and Source Serif 4 wordmark.
 */
export function EventraLogo({
  size = 'md',
  showTagline = false,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}) {
  const iconSize = size === 'sm' ? 'size-6' : size === 'lg' ? 'size-10' : 'size-8';
  const wordmarkSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <EventraIcon className={cn(iconSize, 'drop-shadow-xs')} />
      <span className="flex flex-col leading-none">
        <span className={cn('font-serif font-bold tracking-tight text-foreground', wordmarkSize)}>
          Eventra
        </span>
        {showTagline ? (
          <span className="mt-0.5 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
            Events &amp; Ticketing
          </span>
        ) : null}
      </span>
    </span>
  );
}
