/**
 * Event detail & ticket booking page rendered at `/events/:id`.
 * Displays event metadata, organiser card, live ticket tier availability,
 * quantity selector (1-10), transactional booking, and a confirmation dialog
 * showing the generated EVT-XXXXXX booking reference.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, Calendar, CheckCircle2, Clock, MapPin, Ticket } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState, ErrorAlert, EventBanner, Skeleton } from '@/components/ui/feedback';
import { Label, Select } from '@/components/ui/form-controls';
import { useAuth } from '@/features/auth/useAuth';
import { createReservationApi } from '@/features/reservations/api';
import { getErrorMessage } from '@/lib/apiClient';
import type { Reservation, TicketType } from '@/lib/types';
import { cn, formatEventDateTime, formatPrice } from '@/lib/utils';
import { getEventDetailApi } from './api';

/** Event detail and instant ticket reservation screen. */
export function EventDetailPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuth();

  const [selectedTierId, setSelectedTierId] = React.useState<number | null>(null);
  const [quantity, setQuantity] = React.useState(1);
  const [bookingError, setBookingError] = React.useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = React.useState<Reservation | null>(null);

  const eventQuery = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => getEventDetailApi(eventId),
    enabled: Number.isInteger(eventId) && eventId > 0,
  });

  // Automatically pick the first available ticket tier when event data arrives.
  React.useEffect(() => {
    if (!eventQuery.data) return;
    const availableTier =
      eventQuery.data.ticketTypes.find((t) => t.availableQuantity > 0) ??
      eventQuery.data.ticketTypes[0] ??
      null;
    setSelectedTierId((prev) =>
      prev && eventQuery.data.ticketTypes.some((t) => t.id === prev)
        ? prev
        : (availableTier?.id ?? null),
    );
  }, [eventQuery.data]);

  const bookingMutation = useMutation({
    mutationFn: createReservationApi,
    onSuccess: (reservation) => {
      setBookingError(null);
      setConfirmedBooking(reservation);
      void queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
      void queryClient.invalidateQueries({ queryKey: ['public-events'] });
      void queryClient.invalidateQueries({ queryKey: ['my-reservations'] });
    },
    onError: (error) => {
      setBookingError(getErrorMessage(error, 'Could not complete reservation.'));
    },
  });

  if (!Number.isInteger(eventId) || eventId <= 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorAlert message="Invalid event ID in URL." />
      </div>
    );
  }

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="aspect-[21/9] w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (eventQuery.isError) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12">
        <ErrorAlert
          message={getErrorMessage(eventQuery.error, 'Event could not be loaded.')}
          onRetry={() => void eventQuery.refetch()}
        />
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft className="size-4" />
            Back to events
          </Link>
        </Button>
      </div>
    );
  }

  const event = eventQuery.data;
  if (!event) {
    return null;
  }

  const selectedTier: TicketType | undefined = event.ticketTypes.find(
    (t) => t.id === selectedTierId,
  );
  const maxBookable = selectedTier ? Math.min(10, selectedTier.availableQuantity) : 0;
  const isBookable = event.effectiveStatus === 'published' && maxBookable > 0;
  const canManageEvent = Boolean(user && (user.role === 'admin' || user.id === event.organiserId));

  const handleReserve = () => {
    setBookingError(null);
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(`/events/${event.id}`)}`);
      return;
    }
    if (!selectedTier) {
      setBookingError('Please select a ticket tier.');
      return;
    }
    bookingMutation.mutate({
      ticketTypeId: selectedTier.id,
      quantity: Math.min(quantity, maxBookable),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft className="size-4" />
            Back to discovery
          </Link>
        </Button>
        {canManageEvent ? (
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/organiser/events/${event.id}/edit`}>Edit Event</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={`/organiser/events/${event.id}/attendees`}>Attendees</Link>
            </Button>
          </div>
        ) : null}
      </div>

      {/* Hero banner */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="relative aspect-[21/9] max-h-[380px] w-full overflow-hidden bg-muted">
          <EventBanner src={event.bannerImageUrl} alt={event.title} className="h-full w-full" />
        </div>
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={event.effectiveStatus} />
            {event.categories.map((cat) => (
              <Badge key={cat.id} variant="accent">
                {cat.name}
              </Badge>
            ))}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {event.title}
          </h1>

          <div className="mt-5 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">Starts</p>
                <p className="text-muted-foreground">{formatEventDateTime(event.startTime)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">Ends</p>
                <p className="text-muted-foreground">{formatEventDateTime(event.endTime)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">{event.venueName}</p>
                <p className="text-muted-foreground">
                  {event.venueAddress}, {event.city}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content + Ticket reservation column */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl">About this event</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-7 text-foreground/90">
                {event.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-xl">Hosted by</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Building2 className="size-6" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {event.organiser.organisationName ?? event.organiser.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Organised by {event.organiser.fullName}
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to={`/organisers/${event.organiser.id}`}>View organiser profile</Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Sticky ticket checkout card */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-serif text-xl">
                <Ticket className="size-5 text-primary" />
                Select Tickets
              </CardTitle>
              <CardDescription>
                {event.effectiveStatus === 'published'
                  ? 'Real-time availability protected by atomic booking.'
                  : `Booking is closed (${event.effectiveStatus}).`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {bookingError ? <ErrorAlert message={bookingError} /> : null}

              {event.ticketTypes.length === 0 ? (
                <EmptyState
                  title="No ticket tiers yet"
                  description="The organiser has not added ticket options for this event."
                  className="py-8"
                />
              ) : (
                <>
                  <div className="space-y-2.5" role="radiogroup" aria-label="Ticket tiers">
                    {event.ticketTypes.map((tier) => {
                      const soldOut = tier.availableQuantity === 0;
                      const active = selectedTierId === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          disabled={soldOut || event.effectiveStatus !== 'published'}
                          onClick={() => {
                            setSelectedTierId(tier.id);
                            setQuantity(1);
                          }}
                          className={cn(
                            'w-full rounded-lg border p-3.5 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
                            active
                              ? 'border-primary bg-primary/10 ring-1 ring-primary'
                              : 'border-border bg-background/60 hover:border-primary/40',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-foreground">{tier.name}</p>
                              {tier.description ? (
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {tier.description}
                                </p>
                              ) : null}
                            </div>
                            <span className="shrink-0 font-mono text-sm font-semibold text-foreground">
                              {formatPrice(tier.price)}
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {soldOut
                              ? 'Sold out'
                              : `${tier.availableQuantity} of ${tier.totalQuantity} remaining`}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {isBookable && selectedTier ? (
                    <div className="space-y-4 border-t border-border pt-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="ticket-qty">Quantity (max {maxBookable})</Label>
                        <Select
                          id="ticket-qty"
                          value={String(Math.min(quantity, maxBookable))}
                          onChange={(e) => setQuantity(Number(e.target.value))}
                        >
                          {Array.from({ length: maxBookable }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'ticket' : 'tickets'}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
                        <span className="text-muted-foreground">Total</span>
                        <span className="font-mono text-lg font-bold text-foreground">
                          {formatPrice(selectedTier.price * Math.min(quantity, maxBookable))}
                        </span>
                      </div>

                      <Button
                        type="button"
                        className="w-full"
                        size="lg"
                        disabled={bookingMutation.isPending}
                        onClick={handleReserve}
                      >
                        {bookingMutation.isPending
                          ? 'Reserving tickets...'
                          : isAuthenticated
                            ? 'Reserve Tickets'
                            : 'Sign in to Reserve'}
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation dialog */}
      <Dialog
        open={Boolean(confirmedBooking)}
        onOpenChange={(open) => {
          if (!open) setConfirmedBooking(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="size-6" />
            </div>
            <DialogTitle className="font-serif text-2xl">Booking confirmed!</DialogTitle>
            <DialogDescription>
              Your seats are locked in. Keep your booking reference handy for event check-in.
            </DialogDescription>
          </DialogHeader>

          {confirmedBooking ? (
            <div className="space-y-3 rounded-lg border border-border bg-muted/60 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Booking Reference</span>
                <span className="rounded bg-card px-2 py-0.5 font-mono text-base font-bold text-primary">
                  {confirmedBooking.bookingReference}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Event</span>
                <span className="font-medium text-foreground">{confirmedBooking.event.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Ticket Tier</span>
                <span className="font-medium text-foreground">
                  {confirmedBooking.ticketType.name} × {confirmedBooking.quantity}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">Total Paid</span>
                <span className="font-mono font-bold text-foreground">
                  {formatPrice(confirmedBooking.totalAmount)}
                </span>
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmedBooking(null)}>
              Stay on event
            </Button>
            <Button asChild>
              <Link to="/bookings">View My Bookings</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
