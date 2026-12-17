/**
 * Edit Event & Ticket Tier Manager rendered at `/organiser/events/:id/edit`.
 * Allows updating event metadata, categories, banner (URL or Cloudinary upload),
 * lifecycle status transitions, and full CRUD on ticket types.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, Upload, Users } from 'lucide-react';
import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorAlert, EventBanner, Skeleton, SuccessAlert } from '@/components/ui/feedback';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import {
  createTicketTypeApi,
  deleteTicketTypeApi,
  getEventDetailApi,
  listCategoriesApi,
  updateEventApi,
  updateEventStatusApi,
  updateTicketTypeApi,
  uploadBannerFileApi,
} from '@/features/events/api';
import { getErrorMessage } from '@/lib/apiClient';
import type { EventStatus, TicketType } from '@/lib/types';
import { cn, formatPrice, toDateTimeLocalValue } from '@/lib/utils';

/** Organiser editor for event metadata, status transitions, and ticket tiers. */
export function EditEventPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const queryClient = useQueryClient();

  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [venueName, setVenueName] = React.useState('');
  const [venueAddress, setVenueAddress] = React.useState('');
  const [city, setCity] = React.useState('');
  const [startTime, setStartTime] = React.useState('');
  const [endTime, setEndTime] = React.useState('');
  const [bannerImageUrl, setBannerImageUrl] = React.useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = React.useState<number[]>([]);
  const [uploadingBanner, setUploadingBanner] = React.useState(false);

  const [newTierName, setNewTierName] = React.useState('');
  const [newTierDesc, setNewTierDesc] = React.useState('');
  const [newTierPrice, setNewTierPrice] = React.useState('0');
  const [newTierQty, setNewTierQty] = React.useState('50');

  const [editingTier, setEditingTier] = React.useState<{
    id: number;
    name: string;
    price: string;
    totalQuantity: string;
  } | null>(null);

  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const eventQuery = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => getEventDetailApi(eventId),
    enabled: Number.isInteger(eventId) && eventId > 0,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: listCategoriesApi,
  });

  React.useEffect(() => {
    if (!eventQuery.data) return;
    const ev = eventQuery.data;
    setTitle(ev.title);
    setDescription(ev.description);
    setVenueName(ev.venueName);
    setVenueAddress(ev.venueAddress);
    setCity(ev.city);
    setStartTime(toDateTimeLocalValue(ev.startTime));
    setEndTime(toDateTimeLocalValue(ev.endTime));
    setBannerImageUrl(ev.bannerImageUrl ?? '');
    setSelectedCategoryIds(ev.categories.map((c) => c.id));
  }, [eventQuery.data]);

  const invalidateEvent = () => {
    void queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    void queryClient.invalidateQueries({ queryKey: ['my-events'] });
    void queryClient.invalidateQueries({ queryKey: ['public-events'] });
  };

  const updateEventMutation = useMutation({
    mutationFn: (payload: Parameters<typeof updateEventApi>[1]) => updateEventApi(eventId, payload),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Event details saved.' });
      invalidateEvent();
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const statusMutation = useMutation({
    mutationFn: (status: EventStatus) => updateEventStatusApi(eventId, status),
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        text: `Event status changed to ${res.event.effectiveStatus}.`,
      });
      invalidateEvent();
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const addTierMutation = useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string | null;
      price: number;
      totalQuantity: number;
    }) => createTicketTypeApi(eventId, payload),
    onSuccess: () => {
      setNewTierName('');
      setNewTierDesc('');
      setNewTierPrice('0');
      setNewTierQty('50');
      setFeedback({ type: 'success', text: 'Ticket tier added.' });
      invalidateEvent();
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const editTierMutation = useMutation({
    mutationFn: ({
      tierId,
      payload,
    }: {
      tierId: number;
      payload: { name?: string; price?: number; totalQuantity?: number };
    }) => updateTicketTypeApi(eventId, tierId, payload),
    onSuccess: () => {
      setEditingTier(null);
      setFeedback({ type: 'success', text: 'Ticket tier updated.' });
      invalidateEvent();
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const deleteTierMutation = useMutation({
    mutationFn: (tierId: number) => deleteTicketTypeApi(eventId, tierId),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Ticket tier deleted.' });
      invalidateEvent();
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingBanner(true);
    try {
      const uploaded = await uploadBannerFileApi(file);
      setBannerImageUrl(uploaded.url);
      setFeedback({
        type: 'success',
        text: 'Banner uploaded! Click "Save Event Details" to apply.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  if (eventQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-10">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorAlert
          message={getErrorMessage(eventQuery.error, 'Could not load event.')}
          onRetry={() => void eventQuery.refetch()}
        />
      </div>
    );
  }

  const event = eventQuery.data;
  const isLocked = event.effectiveStatus === 'cancelled' || event.effectiveStatus === 'completed';

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    updateEventMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim(),
      city: city.trim(),
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      bannerImageUrl: bannerImageUrl.trim() || null,
      categoryIds: selectedCategoryIds,
    });
  };

  const handleAddTier = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    addTierMutation.mutate({
      name: newTierName.trim(),
      description: newTierDesc.trim() || null,
      price: Number(newTierPrice || 0),
      totalQuantity: Number(newTierQty || 1),
    });
  };

  const startEditingTier = (tier: TicketType) => {
    setEditingTier({
      id: tier.id,
      name: tier.name,
      price: String(tier.price),
      totalQuantity: String(tier.totalQuantity),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-1 -ml-3">
            <Link to="/organiser">
              <ArrowLeft className="size-4" />
              Back to dashboard
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl font-bold text-foreground">Manage Event</h1>
            <StatusBadge status={event.effectiveStatus} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={`/organiser/events/${event.id}/attendees`}>
              <Users className="size-4" />
              Attendees
            </Link>
          </Button>
          {event.effectiveStatus === 'draft' ? (
            <Button
              type="button"
              size="sm"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate('published')}
            >
              Publish Event
            </Button>
          ) : null}
          {event.effectiveStatus === 'published' ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate('draft')}
              >
                Unpublish
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate('completed')}
              >
                Mark Completed
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate('cancelled')}
              >
                Cancel Event
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {feedback ? (
        feedback.type === 'success' ? (
          <SuccessAlert message={feedback.text} />
        ) : (
          <ErrorAlert message={feedback.text} />
        )
      ) : null}

      <form onSubmit={handleSaveDetails} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Event Metadata</CardTitle>
            <CardDescription>
              {isLocked
                ? `This event is ${event.effectiveStatus} and can no longer be edited.`
                : 'Update schedule, venue, banner, or category tags.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isLocked}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isLocked}
                rows={4}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-venue">Venue</Label>
                <Input
                  id="edit-venue"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  disabled={isLocked}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-address">Address</Label>
                <Input
                  id="edit-address"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  disabled={isLocked}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-city">City</Label>
                <Input
                  id="edit-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={isLocked}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-start">Start time</Label>
                <Input
                  id="edit-start"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  disabled={isLocked}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-end">End time</Label>
                <Input
                  id="edit-end"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  disabled={isLocked}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Banner image</Label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  type="url"
                  value={bannerImageUrl}
                  onChange={(e) => setBannerImageUrl(e.target.value)}
                  disabled={isLocked}
                  placeholder="https://..."
                  className="flex-1"
                />
                {!isLocked ? (
                  <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground hover:bg-secondary/80">
                    <Upload className="size-4" />
                    {uploadingBanner ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleBannerUpload}
                      disabled={uploadingBanner}
                      className="hidden"
                    />
                  </label>
                ) : null}
              </div>
              <div className="overflow-hidden rounded-lg border border-border">
                <EventBanner
                  src={bannerImageUrl || null}
                  alt={title}
                  className="aspect-[21/9] max-h-40 w-full"
                />
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Categories</legend>
              <div className="flex flex-wrap gap-2">
                {categoriesQuery.data?.map((cat) => {
                  const active = selectedCategoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        setSelectedCategoryIds((prev) =>
                          prev.includes(cat.id)
                            ? prev.filter((cid) => cid !== cat.id)
                            : [...prev, cat.id],
                        )
                      }
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-foreground',
                      )}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {!isLocked ? (
              <Button type="submit" disabled={updateEventMutation.isPending}>
                {updateEventMutation.isPending ? 'Saving...' : 'Save Event Details'}
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </form>

      {/* Ticket Tiers Manager */}
      <Card>
        <CardHeader>
          <CardTitle>Ticket Tiers ({event.ticketTypes.length})</CardTitle>
          <CardDescription>
            Capacity edits run transactionally so total seats can never drop below tickets already
            sold.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-3">
            {event.ticketTypes.map((tier) => {
              const sold = tier.totalQuantity - tier.availableQuantity;
              const isEditingThis = editingTier?.id === tier.id;

              return (
                <div key={tier.id} className="rounded-lg border border-border bg-muted/40 p-4">
                  {isEditingThis && editingTier ? (
                    <div className="grid gap-3 sm:grid-cols-4">
                      <Input
                        value={editingTier.name}
                        onChange={(e) => setEditingTier({ ...editingTier, name: e.target.value })}
                        aria-label="Tier name"
                      />
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={editingTier.price}
                        onChange={(e) => setEditingTier({ ...editingTier, price: e.target.value })}
                        aria-label="Tier price"
                      />
                      <Input
                        type="number"
                        min={Math.max(1, sold)}
                        value={editingTier.totalQuantity}
                        onChange={(e) =>
                          setEditingTier({ ...editingTier, totalQuantity: e.target.value })
                        }
                        aria-label="Total quantity"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={editTierMutation.isPending}
                          onClick={() =>
                            editTierMutation.mutate({
                              tierId: tier.id,
                              payload: {
                                name: editingTier.name.trim(),
                                price: Number(editingTier.price),
                                totalQuantity: Number(editingTier.totalQuantity),
                              },
                            })
                          }
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingTier(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-foreground">
                          {tier.name}{' '}
                          <span className="ml-2 font-mono text-sm text-primary">
                            {formatPrice(tier.price)}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {sold} sold · {tier.availableQuantity} available · {tier.totalQuantity}{' '}
                          total
                        </p>
                      </div>
                      {!isLocked ? (
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEditingTier(tier)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${tier.name}`}
                            disabled={deleteTierMutation.isPending}
                            onClick={() => deleteTierMutation.mutate(tier.id)}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!isLocked ? (
            <form
              onSubmit={handleAddTier}
              className="grid gap-3 border-t border-border pt-5 sm:grid-cols-12"
            >
              <div className="space-y-1 sm:col-span-4">
                <Label htmlFor="new-tier-name">New tier name</Label>
                <Input
                  id="new-tier-name"
                  placeholder="VIP / Student Pass"
                  value={newTierName}
                  onChange={(e) => setNewTierName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1 sm:col-span-3">
                <Label htmlFor="new-tier-price">Price (USD)</Label>
                <Input
                  id="new-tier-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={newTierPrice}
                  onChange={(e) => setNewTierPrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="new-tier-qty">Seats</Label>
                <Input
                  id="new-tier-qty"
                  type="number"
                  min={1}
                  value={newTierQty}
                  onChange={(e) => setNewTierQty(e.target.value)}
                  required
                />
              </div>
              <div className="flex items-end sm:col-span-3">
                <Button type="submit" className="w-full" disabled={addTierMutation.isPending}>
                  <Plus className="size-4" />
                  Add Tier
                </Button>
              </div>
              <div className="space-y-1 sm:col-span-12">
                <Label htmlFor="new-tier-desc">Description (optional)</Label>
                <Input
                  id="new-tier-desc"
                  placeholder="Optional tier description..."
                  value={newTierDesc}
                  onChange={(e) => setNewTierDesc(e.target.value)}
                />
              </div>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
