/**
 * Home & Event Discovery page rendered at `/`.
 * Supports keyword search, category pills, city, price range, timeframe, sorting,
 * pagination, and explicit loading, empty, and error states.
 */

import { useQuery } from '@tanstack/react-query';
import { CalendarSearch, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorAlert, PaginationBar, Skeleton } from '@/components/ui/feedback';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { useAuth } from '@/features/auth/useAuth';
import { getErrorMessage } from '@/lib/apiClient';
import { cn } from '@/lib/utils';
import { listCategoriesApi, listPublicEventsApi, type PublicEventFilters } from './api';
import { EventCard } from './EventCard';

const DEFAULT_FILTERS: PublicEventFilters = {
  q: '',
  category: '',
  city: '',
  minPrice: '',
  maxPrice: '',
  timeframe: 'upcoming',
  sort: 'date_asc',
  page: 1,
  limit: 9,
};

/** Public event discovery page with filter toolbar and responsive event grid. */
export function EventDiscoveryPage() {
  const { user } = useAuth();
  const [filters, setFilters] = React.useState<PublicEventFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = React.useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = React.useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: listCategoriesApi,
  });

  const eventsQuery = useQuery({
    queryKey: ['public-events', filters],
    queryFn: () => listPublicEventsApi(filters),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
  };

  const hasActiveFilters = Boolean(
    filters.q ||
    filters.category ||
    filters.city ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.timeframe !== 'upcoming',
  );

  return (
    <div>
      {/* Editorial Hero Banner */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
              Live Experiences &amp; Instant Ticketing
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Discover events worth showing up for.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Explore concerts, tech summits, workshops, and local meetups. Reserve seats with
              real-time inventory protection—or launch your own event in minutes.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search events by title, venue, or city"
                placeholder="Search events by title, venue, or city..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-12 pl-10 text-base"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="lg" className="h-12 flex-1 sm:flex-initial">
                Search Events
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12"
                onClick={() => setShowAdvancedFilters((v) => !v)}
              >
                <SlidersHorizontal className="size-4" />
                Filters
              </Button>
            </div>
          </form>

          {/* Category filter pills */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, category: '', page: 1 }))}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                !filters.category
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-foreground hover:bg-accent',
              )}
            >
              All Categories
            </button>
            {categoriesQuery.data?.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    category: prev.category === cat.slug ? '' : cat.slug,
                    page: 1,
                  }))
                }
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  filters.category === cat.slug
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:bg-accent',
                )}
              >
                {cat.name}
                {typeof cat.publishedEventCount === 'number' && cat.publishedEventCount > 0 ? (
                  <span className="ml-1.5 opacity-75">({cat.publishedEventCount})</span>
                ) : null}
              </button>
            ))}
          </div>

          {/* Expandable advanced filters */}
          {showAdvancedFilters ? (
            <Card className="mt-5 grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1.5">
                <Label htmlFor="filter-city">City</Label>
                <Input
                  id="filter-city"
                  placeholder="e.g. Lagos, London"
                  value={filters.city ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, city: e.target.value, page: 1 }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-min-price">Min price (USD)</Label>
                <Input
                  id="filter-min-price"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={filters.minPrice ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, minPrice: e.target.value, page: 1 }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-max-price">Max price (USD)</Label>
                <Input
                  id="filter-max-price"
                  type="number"
                  min={0}
                  placeholder="Any"
                  value={filters.maxPrice ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, maxPrice: e.target.value, page: 1 }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-timeframe">Timeframe</Label>
                <Select
                  id="filter-timeframe"
                  value={filters.timeframe ?? 'upcoming'}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      timeframe: e.target.value as PublicEventFilters['timeframe'],
                      page: 1,
                    }))
                  }
                >
                  <option value="upcoming">Upcoming events</option>
                  <option value="past">Past / completed</option>
                  <option value="all">All public events</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filter-sort">Sort by</Label>
                <Select
                  id="filter-sort"
                  value={filters.sort ?? 'date_asc'}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sort: e.target.value as PublicEventFilters['sort'],
                      page: 1,
                    }))
                  }
                >
                  <option value="date_asc">Soonest first</option>
                  <option value="date_desc">Latest date first</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                  <option value="newest">Newly added</option>
                </Select>
              </div>
            </Card>
          ) : null}
        </div>
      </section>

      {/* Results section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              {filters.timeframe === 'past'
                ? 'Past Events'
                : filters.timeframe === 'all'
                  ? 'All Events'
                  : 'Upcoming Events'}
            </h2>
            {eventsQuery.data ? (
              <p className="text-sm text-muted-foreground">
                Showing {eventsQuery.data.items.length} of {eventsQuery.data.meta.total} event
                {eventsQuery.data.meta.total === 1 ? '' : 's'}
              </p>
            ) : null}
          </div>

          {hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="size-3.5" />
              Reset filters
            </Button>
          ) : null}
        </div>

        {eventsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="overflow-hidden">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </Card>
            ))}
          </div>
        ) : eventsQuery.isError ? (
          <ErrorAlert
            message={getErrorMessage(eventsQuery.error, 'Could not load events.')}
            onRetry={() => void eventsQuery.refetch()}
          />
        ) : eventsQuery.data && eventsQuery.data.items.length === 0 ? (
          <EmptyState
            icon={<CalendarSearch className="size-6" />}
            title={hasActiveFilters ? 'No matching events found' : 'No published events yet'}
            description={
              hasActiveFilters
                ? 'Try widening your keyword, category, city, or price filters.'
                : 'Be the first organiser to publish an upcoming event on Eventra.'
            }
            action={
              hasActiveFilters ? (
                <Button type="button" variant="outline" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : user?.role === 'organiser' || user?.role === 'admin' ? (
                <Button asChild>
                  <Link to="/organiser/events/new">Create your first event</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link to="/register">Become an organiser</Link>
                </Button>
              )
            }
          />
        ) : eventsQuery.data ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {eventsQuery.data.items.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            <PaginationBar
              meta={eventsQuery.data.meta}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          </>
        ) : null}
      </section>
    </div>
  );
}
