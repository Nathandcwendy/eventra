/**
 * Organiser attendee list & check-in console rendered at `/organiser/events/:id/attendees`.
 * Displays aggregated ticket & revenue cards, searchable attendee table,
 * one-click Check In, and organiser-side booking cancellation.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, DollarSign, Search, Ticket, Users, XCircle } from 'lucide-react';
import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  EmptyState,
  ErrorAlert,
  PaginationBar,
  Skeleton,
  SuccessAlert,
} from '@/components/ui/feedback';
import { Input, Select } from '@/components/ui/form-controls';
import { getEventDetailApi } from '@/features/events/api';
import {
  cancelReservationApi,
  checkInReservationApi,
  listEventReservationsApi,
} from '@/features/reservations/api';
import { getErrorMessage } from '@/lib/apiClient';
import type { ReservationStatus } from '@/lib/types';
import { formatCurrency, formatPrice, formatShortDate } from '@/lib/utils';

/** Organiser attendee roster and live check-in view for a single event. */
export function EventAttendeesPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const queryClient = useQueryClient();

  const [q, setQ] = React.useState('');
  const [status, setStatus] = React.useState<ReservationStatus | ''>('');
  const [page, setPage] = React.useState(1);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const eventQuery = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => getEventDetailApi(eventId),
    enabled: Number.isInteger(eventId) && eventId > 0,
  });

  const reservationsQuery = useQuery({
    queryKey: ['event-reservations', eventId, { q, status, page }],
    queryFn: () => listEventReservationsApi(eventId, { q: q.trim(), status, page, limit: 15 }),
    enabled: Number.isInteger(eventId) && eventId > 0,
  });

  const checkInMutation = useMutation({
    mutationFn: (reservationId: number) => checkInReservationApi(eventId, reservationId),
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        text: `Checked in ${updated.attendee.fullName} (${updated.bookingReference}).`,
      });
      void queryClient.invalidateQueries({ queryKey: ['event-reservations', eventId] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelReservationApi,
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        text: `Cancelled reservation ${updated.bookingReference}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['event-reservations', eventId] });
      void queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const summary = reservationsQuery.data?.summary;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-1 -ml-3">
            <Link to="/organiser">
              <ArrowLeft className="size-4" />
              Back to dashboard
            </Link>
          </Button>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            {eventQuery.data?.title ?? 'Event Attendees'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search attendees by name, email, or booking reference and manage check-ins.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to={`/organiser/events/${eventId}/edit`}>Edit Event &amp; Tiers</Link>
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Ticket className="size-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Tickets Sold</p>
              <p className="font-mono text-xl font-bold">{summary?.ticketsSold ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-300" />
            <div>
              <p className="text-xs text-muted-foreground">Checked In</p>
              <p className="font-mono text-xl font-bold">{summary?.checkedInCount ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Users className="size-5 text-accent-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Confirmed</p>
              <p className="font-mono text-xl font-bold">{summary?.confirmedCount ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <DollarSign className="size-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className="font-mono text-xl font-bold">
                {formatCurrency(summary?.totalRevenue ?? 0)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by attendee name, email, or EVT-XXXXXX reference..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Filter bookings by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ReservationStatus | '');
            setPage(1);
          }}
          className="sm:w-44"
        >
          <option value="">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked_in">Checked In</option>
          <option value="cancelled">Cancelled</option>
        </Select>
      </div>

      {feedback ? (
        feedback.type === 'success' ? (
          <SuccessAlert message={feedback.text} />
        ) : (
          <ErrorAlert message={feedback.text} />
        )
      ) : null}

      {reservationsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : reservationsQuery.isError ? (
        <ErrorAlert
          message={getErrorMessage(reservationsQuery.error, 'Could not load attendee list.')}
          onRetry={() => void reservationsQuery.refetch()}
        />
      ) : reservationsQuery.data && reservationsQuery.data.reservations.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title="No matching reservations"
          description="Attendees who book tickets for this event will appear here."
        />
      ) : reservationsQuery.data ? (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/60 text-xs text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Attendee</th>
                    <th className="px-4 py-3">Tier &amp; Qty</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Booked</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reservationsQuery.data.reservations.map((res) => (
                    <tr key={res.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono font-semibold text-foreground">
                        {res.bookingReference}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{res.attendee.fullName}</p>
                        <p className="text-xs text-muted-foreground">{res.attendee.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        {res.ticketType.name} × {res.quantity}
                      </td>
                      <td className="px-4 py-3 font-mono font-medium">
                        {formatPrice(res.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={res.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatShortDate(res.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {res.status === 'confirmed' ? (
                          <div className="inline-flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={checkInMutation.isPending}
                              onClick={() => checkInMutation.mutate(res.id)}
                            >
                              <CheckCircle2 className="size-3.5" />
                              Check In
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={cancelMutation.isPending}
                              onClick={() => cancelMutation.mutate(res.id)}
                            >
                              <XCircle className="size-3.5 text-destructive" />
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <PaginationBar meta={reservationsQuery.data.meta} onPageChange={setPage} />
        </>
      ) : null}
    </div>
  );
}
