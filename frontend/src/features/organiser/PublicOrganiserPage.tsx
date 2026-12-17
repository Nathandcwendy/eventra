/**
 * Public organiser profile page rendered at `/organisers/:id`.
 */

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, CalendarCheck, Globe, Mail } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorAlert, Skeleton } from '@/components/ui/feedback';
import { getErrorMessage } from '@/lib/apiClient';
import { formatShortDate } from '@/lib/utils';
import { getPublicOrganiserApi } from './api';

/** Public organiser overview displaying bio, website, contact email, and published event count. */
export function PublicOrganiserPage() {
  const { id } = useParams();
  const organiserId = Number(id);

  const query = useQuery({
    queryKey: ['public-organiser', organiserId],
    queryFn: () => getPublicOrganiserApi(organiserId),
    enabled: Number.isInteger(organiserId) && organiserId > 0,
  });

  if (!Number.isInteger(organiserId) || organiserId <= 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorAlert message="Invalid organiser ID." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/">
          <ArrowLeft className="size-4" />
          Back to events
        </Link>
      </Button>

      {query.isLoading ? (
        <Skeleton className="h-56 w-full rounded-xl" />
      ) : query.isError ? (
        <ErrorAlert
          message={getErrorMessage(query.error, 'Organiser profile not found.')}
          onRetry={() => void query.refetch()}
        />
      ) : query.data ? (
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {query.data.logoUrl ? (
              <img
                src={query.data.logoUrl}
                alt={query.data.organisationName}
                className="size-16 rounded-xl border border-border object-cover"
              />
            ) : (
              <div className="flex size-16 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Building2 className="size-8" />
              </div>
            )}
            <div>
              <CardTitle className="font-serif text-2xl">{query.data.organisationName}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Managed by {query.data.fullName} · Joined {formatShortDate(query.data.createdAt)}
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {query.data.bio ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {query.data.bio}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">No organiser bio provided yet.</p>
            )}

            <div className="grid gap-3 rounded-lg border border-border bg-muted/50 p-4 text-sm sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <CalendarCheck className="size-4 text-primary" />
                <span>
                  <strong className="text-foreground">{query.data.publishedEventsCount}</strong>{' '}
                  published event{query.data.publishedEventsCount === 1 ? '' : 's'}
                </span>
              </div>

              {query.data.contactEmail ? (
                <a
                  href={`mailto:${query.data.contactEmail}`}
                  className="flex items-center gap-2 truncate text-primary hover:underline"
                >
                  <Mail className="size-4 shrink-0" />
                  <span className="truncate">{query.data.contactEmail}</span>
                </a>
              ) : null}

              {query.data.websiteUrl ? (
                <a
                  href={query.data.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 truncate text-primary hover:underline"
                >
                  <Globe className="size-4 shrink-0" />
                  <span className="truncate">Visit website</span>
                </a>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
