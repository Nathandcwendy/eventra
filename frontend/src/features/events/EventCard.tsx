/**
 * Reusable event discovery card displaying banner, status, categories, schedule,
 * city/venue, price range, and remaining seat availability.
 */

import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EventBanner } from '@/components/ui/feedback';
import type { EventSummary } from '@/lib/types';
import { formatEventDateTime, formatPriceRange } from '@/lib/utils';

/** Clickable event summary card used on the Event Discovery grid. */
export function EventCard({ event }: { event: EventSummary }) {
  const isSoldOut = event.pricing.tierCount > 0 && event.pricing.totalAvailable === 0;
  const isLowStock = event.pricing.totalAvailable > 0 && event.pricing.totalAvailable <= 10;

  return (
    <Link to={`/events/${event.id}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
          <EventBanner
            src={event.bannerImageUrl}
            alt={event.title}
            className="h-full w-full transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {event.effectiveStatus !== 'published' ? (
              <StatusBadge status={event.effectiveStatus} />
            ) : null}
            {isSoldOut ? <Badge variant="destructive">Sold Out</Badge> : null}
            {isLowStock ? (
              <Badge variant="warning">{event.pricing.totalAvailable} left</Badge>
            ) : null}
          </div>
          <div className="absolute right-3 bottom-3 rounded-md bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-xs">
            {formatPriceRange(event.pricing.minPrice, event.pricing.maxPrice)}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {event.categories.slice(0, 2).map((cat) => (
              <Badge key={cat.id} variant="accent">
                {cat.name}
              </Badge>
            ))}
          </div>

          <h3 className="line-clamp-2 font-serif text-lg font-bold leading-snug text-foreground group-hover:text-primary">
            {event.title}
          </h3>

          <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
            <p className="flex items-center gap-1.5">
              <Calendar className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{formatEventDateTime(event.startTime)}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {event.venueName}, {event.city}
              </span>
            </p>
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-border pt-3.5 mt-4 text-xs text-muted-foreground">
            <span className="truncate font-medium text-foreground">
              {event.organiser.organisationName ?? event.organiser.fullName}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <Ticket className="size-3.5" />
              {event.pricing.totalAvailable} avail.
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
