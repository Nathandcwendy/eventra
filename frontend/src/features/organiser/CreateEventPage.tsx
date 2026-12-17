/**
 * Create Event page rendered at `/organiser/events/new`.
 * Supports multi-category selection, hybrid banner input (image URL or Cloudinary file upload),
 * and dynamic initial ticket tier rows.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorAlert, EventBanner } from '@/components/ui/feedback';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { createEventApi, listCategoriesApi, uploadBannerFileApi } from '@/features/events/api';
import { getErrorMessage } from '@/lib/apiClient';
import { cn } from '@/lib/utils';

interface DraftTierRow {
  name: string;
  description: string;
  price: string;
  totalQuantity: string;
}

/** Organiser form for creating a new draft event with optional initial ticket tiers. */
export function CreateEventPage() {
  const navigate = useNavigate();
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
  const [tiers, setTiers] = React.useState<DraftTierRow[]>([
    {
      name: 'General Admission',
      description: 'Standard event entry',
      price: '25',
      totalQuantity: '100',
    },
  ]);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [uploadingBanner, setUploadingBanner] = React.useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: listCategoriesApi,
  });

  const createMutation = useMutation({
    mutationFn: createEventApi,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['my-events'] });
      navigate(`/organiser/events/${created.id}/edit`);
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, 'Could not create event.'));
    },
  });

  const toggleCategory = (catId: number) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : prev.length < 5
          ? [...prev, catId]
          : prev,
    );
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingBanner(true);
    try {
      const uploaded = await uploadBannerFileApi(file);
      setBannerImageUrl(uploaded.url);
    } catch (error) {
      setFormError(
        getErrorMessage(error, 'Banner upload failed. You can paste an image URL instead.'),
      );
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (selectedCategoryIds.length === 0) {
      setFormError('Please select at least one category.');
      return;
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setFormError('Please provide valid start and end dates.');
      return;
    }
    if (end.getTime() <= start.getTime()) {
      setFormError('End time must be after start time.');
      return;
    }

    const validTiers = tiers
      .filter((t) => t.name.trim().length > 0)
      .map((t) => ({
        name: t.name.trim(),
        description: t.description.trim() || null,
        price: Number(t.price || 0),
        totalQuantity: Number(t.totalQuantity || 1),
      }));

    createMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim(),
      city: city.trim(),
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      bannerImageUrl: bannerImageUrl.trim() || null,
      categoryIds: selectedCategoryIds,
      ticketTypes: validTiers.length > 0 ? validTiers : undefined,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-3">
            <Link to="/organiser">
              <ArrowLeft className="size-4" />
              Back to dashboard
            </Link>
          </Button>
          <h1 className="font-serif text-3xl font-bold text-foreground">Create New Event</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Events start in <strong>draft</strong> status so you can preview and publish when ready.
          </p>
        </div>
      </div>

      {formError ? <ErrorAlert message={formError} /> : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Event Details</CardTitle>
            <CardDescription>
              Title, description, location, schedule, and categories.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ev-title">Event title *</Label>
              <Input
                id="ev-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Lagos Full-Stack Developers Summit"
                required
                minLength={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev-desc">Description *</Label>
              <Textarea
                id="ev-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what attendees can expect, speakers, agenda, and perks..."
                rows={5}
                required
                minLength={10}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="ev-venue">Venue name *</Label>
                <Input
                  id="ev-venue"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="Landmark Centre"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-address">Street address *</Label>
                <Input
                  id="ev-address"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  placeholder="Plot 2 & 3 Water Corp Rd"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-city">City *</Label>
                <Input
                  id="ev-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lagos"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-start">Start date &amp; time *</Label>
                <Input
                  id="ev-start"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-end">End date &amp; time *</Label>
                <Input
                  id="ev-end"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Categories * (choose 1–5)
              </legend>
              <div className="flex flex-wrap gap-2">
                {categoriesQuery.data?.map((cat) => {
                  const selected = selectedCategoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-foreground hover:bg-accent',
                      )}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </CardContent>
        </Card>

        {/* Hybrid Banner Image (URL + Cloudinary File Upload per ADR-011) */}
        <Card>
          <CardHeader>
            <CardTitle>Banner Image (Optional)</CardTitle>
            <CardDescription>
              Paste an image URL directly or upload a JPG/PNG/WebP file (up to 5 MB) via Cloudinary.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                aria-label="Banner image URL"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={bannerImageUrl}
                onChange={(e) => setBannerImageUrl(e.target.value)}
                className="flex-1"
              />
              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80">
                <Upload className="size-4" />
                {uploadingBanner ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleBannerUpload}
                  disabled={uploadingBanner}
                  className="hidden"
                />
              </label>
            </div>
            <div className="overflow-hidden rounded-lg border border-border">
              <EventBanner
                src={bannerImageUrl || null}
                alt={title || 'Event banner preview'}
                className="aspect-[21/9] max-h-48 w-full"
              />
            </div>
          </CardContent>
        </Card>

        {/* Initial Ticket Tiers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Initial Ticket Tiers</CardTitle>
              <CardDescription>
                At least one ticket tier is required before publishing. You can also add more later.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setTiers((prev) => [
                  ...prev,
                  { name: '', description: '', price: '0', totalQuantity: '50' },
                ])
              }
            >
              <Plus className="size-4" />
              Add Tier
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {tiers.map((tier, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-12"
              >
                <div className="space-y-1 sm:col-span-4">
                  <Label htmlFor={`tier-name-${index}`}>Tier name</Label>
                  <Input
                    id={`tier-name-${index}`}
                    placeholder="Early Bird / VIP"
                    value={tier.name}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, name: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor={`tier-price-${index}`}>Price (USD)</Label>
                  <Input
                    id={`tier-price-${index}`}
                    type="number"
                    min={0}
                    step="0.01"
                    value={tier.price}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, price: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor={`tier-qty-${index}`}>Total seats</Label>
                  <Input
                    id={`tier-qty-${index}`}
                    type="number"
                    min={1}
                    value={tier.totalQuantity}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, totalQuantity: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div className="flex items-end justify-end sm:col-span-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove tier"
                    disabled={tiers.length <= 1}
                    onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
                <div className="space-y-1 sm:col-span-12">
                  <Label htmlFor={`tier-desc-${index}`}>Description (optional)</Label>
                  <Input
                    id={`tier-desc-${index}`}
                    placeholder="Perks included with this ticket..."
                    value={tier.description}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, description: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex flex-wrap justify-end gap-3">
          <Button asChild variant="outline">
            <Link to="/organiser">Cancel</Link>
          </Button>
          <Button type="submit" size="lg" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creating draft...' : 'Create Draft Event'}
          </Button>
        </div>
      </form>
    </div>
  );
}
