/**
 * Admin console rendered at `/admin` (strictly admin role).
 * Displays platform-wide SQL overview metrics plus Radix Tabs for
 * Category CRUD and cross-organiser Event Moderation.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  DollarSign,
  FolderPlus,
  ShieldCheck,
  Tag,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  EmptyState,
  ErrorAlert,
  PaginationBar,
  Skeleton,
  SuccessAlert,
} from '@/components/ui/feedback';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { listCategoriesApi, updateEventStatusApi } from '@/features/events/api';
import { getErrorMessage } from '@/lib/apiClient';
import type { EventStatus } from '@/lib/types';
import { formatCurrency, formatEventDateTime } from '@/lib/utils';
import {
  createCategoryApi,
  deleteCategoryApi,
  getAdminOverviewApi,
  listAdminEventsApi,
} from './api';

/** Admin dashboard providing platform KPIs, category management, and event moderation. */
export function AdminConsolePage() {
  const queryClient = useQueryClient();
  const [catName, setCatName] = React.useState('');
  const [catDesc, setCatDesc] = React.useState('');
  const [eventStatusFilter, setEventStatusFilter] = React.useState<EventStatus | ''>('');
  const [eventSearch, setEventSearch] = React.useState('');
  const [eventPage, setEventPage] = React.useState(1);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['admin-overview'],
    queryFn: getAdminOverviewApi,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: listCategoriesApi,
  });

  const adminEventsQuery = useQuery({
    queryKey: ['admin-events', { eventStatusFilter, eventSearch, eventPage }],
    queryFn: () =>
      listAdminEventsApi({
        status: eventStatusFilter,
        q: eventSearch.trim(),
        page: eventPage,
        limit: 12,
      }),
  });

  const createCatMutation = useMutation({
    mutationFn: createCategoryApi,
    onSuccess: (created) => {
      setCatName('');
      setCatDesc('');
      setFeedback({ type: 'success', text: `Category "${created.name}" created.` });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const deleteCatMutation = useMutation({
    mutationFn: deleteCategoryApi,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Category deleted.' });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const moderateMutation = useMutation({
    mutationFn: ({ eventId, status }: { eventId: number; status: EventStatus }) =>
      updateEventStatusApi(eventId, status),
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        text: `Moderated "${res.event.title}" → ${res.event.effectiveStatus}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['public-events'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const metrics = overviewQuery.data;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary uppercase">
          <ShieldCheck className="size-3.5" />
          Admin Console
        </div>
        <h1 className="mt-2 font-serif text-3xl font-bold text-foreground">
          Platform Overview &amp; Governance
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor Eventra metrics, manage global event categories, and moderate listings.
        </p>
      </div>

      {/* Platform KPI Grid */}
      {overviewQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : overviewQuery.isError ? (
        <ErrorAlert
          message={getErrorMessage(overviewQuery.error, 'Could not load admin overview.')}
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : metrics ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <Users className="size-6 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Users</p>
                <p className="font-mono text-2xl font-bold">{metrics.users.total}</p>
                <p className="text-xs text-muted-foreground">
                  {metrics.users.attendees} att · {metrics.users.organisers} org
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <CalendarDays className="size-6 text-chart-3" />
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Events</p>
                <p className="font-mono text-2xl font-bold">{metrics.events.total}</p>
                <p className="text-xs text-muted-foreground">
                  {metrics.events.publishedUpcoming} live · {metrics.events.draft} draft
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <Ticket className="size-6 text-chart-2" />
              <div>
                <p className="text-xs text-muted-foreground uppercase">Tickets Sold</p>
                <p className="font-mono text-2xl font-bold">{metrics.reservations.ticketsSold}</p>
                <p className="text-xs text-muted-foreground">
                  {metrics.reservations.checkedIn} checked in
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <DollarSign className="size-6 text-emerald-600 dark:text-emerald-300" />
              <div>
                <p className="text-xs text-muted-foreground uppercase">Gross Revenue</p>
                <p className="font-mono text-2xl font-bold">
                  {formatCurrency(metrics.reservations.grossRevenue)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {metrics.categoriesTotal} categories
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {feedback ? (
        feedback.type === 'success' ? (
          <SuccessAlert message={feedback.text} />
        ) : (
          <ErrorAlert message={feedback.text} />
        )
      ) : null}

      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories">
            <Tag className="mr-1.5 size-4" />
            Categories ({categoriesQuery.data?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="events">
            <CalendarDays className="mr-1.5 size-4" />
            Event Moderation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FolderPlus className="size-5 text-primary" />
                Add Category
              </CardTitle>
              <CardDescription>
                Categories are shared across all organisers and event discovery filters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedback(null);
                  createCatMutation.mutate({
                    name: catName.trim(),
                    description: catDesc.trim() || null,
                  });
                }}
                className="grid gap-3 sm:grid-cols-12"
              >
                <div className="space-y-1 sm:col-span-4">
                  <Label htmlFor="admin-cat-name">Category name *</Label>
                  <Input
                    id="admin-cat-name"
                    placeholder="e.g. Comedy & Theatre"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    required
                    minLength={2}
                  />
                </div>
                <div className="space-y-1 sm:col-span-6">
                  <Label htmlFor="admin-cat-desc">Description</Label>
                  <Input
                    id="admin-cat-desc"
                    placeholder="Short category summary..."
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                  />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <Button type="submit" className="w-full" disabled={createCatMutation.isPending}>
                    Create
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoriesQuery.data?.map((cat) => (
              <Card key={cat.id}>
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-foreground">{cat.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">/{cat.slug}</p>
                    {cat.description ? (
                      <p className="mt-1 text-xs text-muted-foreground">{cat.description}</p>
                    ) : null}
                    <p className="mt-2 text-xs font-medium text-primary">
                      {cat.publishedEventCount ?? 0} published event
                      {cat.publishedEventCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${cat.name}`}
                    disabled={deleteCatMutation.isPending}
                    onClick={() => deleteCatMutation.mutate(cat.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="events" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              placeholder="Search all platform events..."
              value={eventSearch}
              onChange={(e) => {
                setEventSearch(e.target.value);
                setEventPage(1);
              }}
              className="flex-1"
            />
            <Select
              aria-label="Filter moderation events by status"
              value={eventStatusFilter}
              onChange={(e) => {
                setEventStatusFilter(e.target.value as EventStatus | '');
                setEventPage(1);
              }}
              className="sm:w-44"
            >
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>

          {adminEventsQuery.isLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : adminEventsQuery.data && adminEventsQuery.data.items.length === 0 ? (
            <EmptyState
              title="No platform events found"
              description="Events created by organisers will appear here for review."
            />
          ) : adminEventsQuery.data ? (
            <>
              <div className="space-y-3">
                {adminEventsQuery.data.items.map((ev) => (
                  <Card key={ev.id}>
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={ev.effectiveStatus} />
                          <span className="text-xs text-muted-foreground">
                            by {ev.organiser.organisationName ?? ev.organiser.fullName} ·{' '}
                            {formatEventDateTime(ev.startTime)}
                          </span>
                        </div>
                        <Link
                          to={`/events/${ev.id}`}
                          className="mt-1 block font-serif text-lg font-bold text-foreground hover:text-primary"
                        >
                          {ev.title}
                        </Link>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {ev.effectiveStatus === 'published' ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={moderateMutation.isPending}
                              onClick={() =>
                                moderateMutation.mutate({ eventId: ev.id, status: 'draft' })
                              }
                            >
                              Unpublish
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={moderateMutation.isPending}
                              onClick={() =>
                                moderateMutation.mutate({ eventId: ev.id, status: 'cancelled' })
                              }
                            >
                              Cancel Event
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <PaginationBar meta={adminEventsQuery.data.meta} onPageChange={setEventPage} />
            </>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
