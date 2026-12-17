/**
 * Organiser dashboard page rendered at `/organiser`.
 * Displays KPI cards, filterable event list, quick status transitions (Publish, Unpublish,
 * Complete, Cancel), booking-safe delete, and shortcuts to Edit & Attendee Management.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CalendarPlus,
  DollarSign,
  Edit3,
  ExternalLink,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';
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
import { deleteEventApi, listMyEventsApi, updateEventStatusApi } from '@/features/events/api';
import { getErrorMessage } from '@/lib/apiClient';
import type { EventStatus } from '@/lib/types';
import { formatCurrency, formatEventDateTime } from '@/lib/utils';

/** Main organiser workspace for managing owned events and tracking ticket revenue. */
export function OrganiserDashboardPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = React.useState<EventStatus | ''>('');
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const query = useQuery({
    queryKey: ['my-events', { statusFilter, q, page }],
    queryFn: () => listMyEventsApi({ status: statusFilter, q: q.trim(), page, limit: 10 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ eventId, status }: { eventId: number; status: EventStatus }) =>
      updateEventStatusApi(eventId, status),
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        text: `Updated "${res.event.title}" to ${res.event.effectiveStatus}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['my-events'] });
      void queryClient.invalidateQueries({ queryKey: ['public-events'] });
    },
    onError: (error) => {
      setFeedback({ type: 'error', text: getErrorMessage(error, 'Status update failed.') });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteEventApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Event deleted.' });
      void queryClient.invalidateQueries({ queryKey: ['my-events'] });
      void queryClient.invalidateQueries({ queryKey: ['public-events'] });
    },
    onError: (error) => {
      setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not delete event.') });
    },
  });

  const items = query.data?.items ?? [];
  const totalTicketsSold = items.reduce((sum, ev) => sum + ev.sales.ticketsSold, 0);
  const totalRevenue = items.reduce((sum, ev) => sum + ev.sales.totalRevenue, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Organiser Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create events, configure ticket tiers, publish listings, and track attendee check-ins.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/organiser/profile">
              <Building2 className="size-4" />
              Organiser Profile
            </Link>
          </Button>
          <Button asChild>
            <Link to="/organiser/events/new">
              <CalendarPlus className="size-4" />
              Create Event
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CalendarPlus className="size-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Matching Events</p>
              <p className="font-mono text-2xl font-bold text-foreground">
                {query.data?.meta.total ?? 0}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Ticket className="size-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">
                Tickets Sold (Page)
              </p>
              <p className="font-mono text-2xl font-bold text-foreground">{totalTicketsSold}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              <DollarSign className="size-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">
                Gross Revenue (Page)
              </p>
              <p className="font-mono text-2xl font-bold text-foreground">
                {formatCurrency(totalRevenue)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Filter your events by title, city, or venue..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as EventStatus | '');
            setPage(1);
          }}
          className="sm:w-48"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="completed">Completed</option>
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

      {query.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorAlert
          message={getErrorMessage(query.error, 'Could not load your events.')}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No events yet"
          description="Create your first draft event, add ticket tiers, and publish it for attendees."
          action={
            <Button asChild>
              <Link to="/organiser/events/new">Create Event</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((event) => (
              <Card key={event.id}>
                <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={event.effectiveStatus} />
                      <span className="text-xs text-muted-foreground">
                        {formatEventDateTime(event.startTime)} · {event.city}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl font-bold text-foreground">{event.title}</h2>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        Tiers:{' '}
                        <strong className="text-foreground">{event.pricing.tierCount}</strong>
                      </span>
                      <span>
                        Sold:{' '}
                        <strong className="text-foreground">
                          {event.sales.ticketsSold}/{event.pricing.totalCapacity}
                        </strong>
                      </span>
                      <span>
                        Revenue:{' '}
                        <strong className="font-mono text-foreground">
                          {formatCurrency(event.sales.totalRevenue)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/events/${event.id}`}>
                        <ExternalLink className="size-3.5" />
                        View
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/organiser/events/${event.id}/edit`}>
                        <Edit3 className="size-3.5" />
                        Edit &amp; Tiers
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/organiser/events/${event.id}/attendees`}>
                        <Users className="size-3.5" />
                        Attendees
                      </Link>
                    </Button>

                    {event.effectiveStatus === 'draft' ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({ eventId: event.id, status: 'published' })
                        }
                      >
                        Publish
                      </Button>
                    ) : null}

                    {event.effectiveStatus === 'published' ? (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({ eventId: event.id, status: 'draft' })
                          }
                        >
                          Unpublish
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({ eventId: event.id, status: 'cancelled' })
                          }
                        >
                          Cancel Event
                        </Button>
                      </>
                    ) : null}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${event.title}`}
                      title="Delete event (only when zero reservations)"
                      disabled={deleteMutation.isPending}
                      onClick={() => deleteMutation.mutate(event.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <PaginationBar meta={query.data?.meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
