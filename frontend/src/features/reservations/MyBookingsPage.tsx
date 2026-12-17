/**
 * Attendee booking history page rendered at `/bookings`.
 * Supports timeframe & status filtering, booking reference display,
 * and pre-event cancellation with a Radix confirmation dialog.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  EmptyState,
  ErrorAlert,
  EventBanner,
  PaginationBar,
  Skeleton,
  SuccessAlert,
} from '@/components/ui/feedback';
import { Label, Select } from '@/components/ui/form-controls';
import { getErrorMessage } from '@/lib/apiClient';
import type { Reservation, ReservationStatus } from '@/lib/types';
import { formatEventDateTime, formatPrice } from '@/lib/utils';
import { cancelReservationApi, listMyReservationsApi } from './api';

/** Authenticated user's ticket reservation history screen. */
export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [timeframe, setTimeframe] = React.useState<'all' | 'upcoming' | 'past'>('all');
  const [status, setStatus] = React.useState<ReservationStatus | ''>('');
  const [page, setPage] = React.useState(1);
  const [cancelTarget, setCancelTarget] = React.useState<Reservation | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const query = useQuery({
    queryKey: ['my-reservations', { timeframe, status, page }],
    queryFn: () => listMyReservationsApi({ timeframe, status, page, limit: 10 }),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelReservationApi,
    onSuccess: (updated) => {
      setCancelTarget(null);
      setFeedback({
        type: 'success',
        text: `Reservation ${updated.bookingReference} was cancelled and seats were restored.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['my-reservations'] });
      void queryClient.invalidateQueries({ queryKey: ['event-detail', updated.eventId] });
      void queryClient.invalidateQueries({ queryKey: ['public-events'] });
    },
    onError: (error) => {
      setCancelTarget(null);
      setFeedback({
        type: 'error',
        text: getErrorMessage(error, 'Could not cancel this reservation.'),
      });
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">My Bookings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your upcoming tickets, booking references, and past event attendance.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="space-y-1">
            <Label htmlFor="bookings-timeframe" className="text-xs text-muted-foreground">
              Timeframe
            </Label>
            <Select
              id="bookings-timeframe"
              value={timeframe}
              onChange={(e) => {
                setTimeframe(e.target.value as 'all' | 'upcoming' | 'past');
                setPage(1);
              }}
              className="w-36"
            >
              <option value="all">All</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="bookings-status" className="text-xs text-muted-foreground">
              Status
            </Label>
            <Select
              id="bookings-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as ReservationStatus | '');
                setPage(1);
              }}
              className="w-36"
            >
              <option value="">All statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="checked_in">Checked In</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
        </div>
      </div>

      {feedback ? (
        feedback.type === 'success' ? (
          <SuccessAlert message={feedback.text} />
        ) : (
          <ErrorAlert message={feedback.text} />
        )
      ) : null}

      {query.isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorAlert
          message={getErrorMessage(query.error, 'Could not load your bookings.')}
          onRetry={() => void query.refetch()}
        />
      ) : query.data && query.data.items.length === 0 ? (
        <EmptyState
          icon={<Ticket className="size-6" />}
          title="No bookings found"
          description="You haven't reserved tickets matching these filters yet."
          action={
            <Button asChild>
              <Link to="/">Browse upcoming events</Link>
            </Button>
          }
        />
      ) : query.data ? (
        <>
          <div className="space-y-4">
            {query.data.items.map((booking) => {
              const canCancel =
                booking.status === 'confirmed' &&
                new Date(booking.event.startTime).getTime() > Date.now();
              return (
                <Card key={booking.id} className="overflow-hidden">
                  <CardContent className="flex flex-col gap-5 p-0 sm:flex-row">
                    <Link
                      to={`/events/${booking.event.id}`}
                      className="block aspect-[16/9] w-full shrink-0 sm:aspect-auto sm:w-48"
                    >
                      <EventBanner
                        src={booking.event.bannerImageUrl}
                        alt={booking.event.title}
                        className="h-full w-full"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={booking.status} />
                            <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                              {booking.bookingReference}
                            </span>
                          </div>
                          <Link
                            to={`/events/${booking.event.id}`}
                            className="mt-2 block font-serif text-xl font-bold text-foreground hover:text-primary"
                          >
                            {booking.event.title}
                          </Link>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="size-3.5 text-primary" />
                              {formatEventDateTime(booking.event.startTime)}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="size-3.5 text-primary" />
                              {booking.event.venueName}, {booking.event.city}
                            </span>
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="font-mono text-lg font-bold text-foreground">
                            {formatPrice(booking.totalAmount)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {booking.ticketType.name} × {booking.quantity}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/events/${booking.event.id}`}>View Event</Link>
                        </Button>
                        {canCancel ? (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => setCancelTarget(booking)}
                          >
                            <XCircle className="size-4" />
                            Cancel Booking
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <PaginationBar meta={query.data.meta} onPageChange={setPage} />
        </>
      ) : null}

      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this reservation?</DialogTitle>
            <DialogDescription>
              Cancelling{' '}
              <span className="font-mono font-semibold text-foreground">
                {cancelTarget?.bookingReference}
              </span>{' '}
              for <strong>{cancelTarget?.event.title}</strong> will release your{' '}
              {cancelTarget?.quantity} seat(s) back into availability.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Tickets
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={cancelMutation.isPending}
              onClick={() => {
                if (cancelTarget) cancelMutation.mutate(cancelTarget.id);
              }}
            >
              {cancelMutation.isPending ? 'Cancelling...' : 'Yes, Cancel Booking'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
