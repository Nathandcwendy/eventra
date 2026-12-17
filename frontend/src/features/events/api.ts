/**
 * Events, categories, ticket types, and banner upload API client functions.
 */

import { apiClient } from '@/lib/apiClient';
import type {
  ApiSuccessResponse,
  Category,
  EventDetail,
  EventStatus,
  EventSummary,
  ManagedEvent,
  PaginationMeta,
  TicketType,
} from '@/lib/types';

export interface PublicEventFilters {
  q?: string;
  category?: string;
  city?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
  timeframe?: 'upcoming' | 'past' | 'all';
  sort?: 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'newest';
  page?: number;
  limit?: number;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  venueName: string;
  venueAddress: string;
  city: string;
  startTime: string;
  endTime: string;
  bannerImageUrl?: string | null;
  categoryIds: number[];
  ticketTypes?: Array<{
    name: string;
    description?: string | null;
    price: number;
    totalQuantity: number;
  }>;
}

export type UpdateEventPayload = Partial<Omit<CreateEventPayload, 'ticketTypes'>>;

export interface TicketTypePayload {
  name: string;
  description?: string | null;
  price: number;
  totalQuantity: number;
}

/** Fetches all public categories with published event counts. */
export async function listCategoriesApi(): Promise<Category[]> {
  const { data } = await apiClient.get<ApiSuccessResponse<Category[]>>('/categories');
  return data.data;
}

/** Searches and filters public events with pagination metadata. */
export async function listPublicEventsApi(
  filters: PublicEventFilters,
): Promise<{ items: EventSummary[]; meta: PaginationMeta }> {
  const cleanParams: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      cleanParams[key] = value;
    }
  }
  const { data } = await apiClient.get<ApiSuccessResponse<EventSummary[]>>('/events', {
    params: cleanParams,
  });
  return {
    items: data.data,
    meta: data.meta ?? { page: 1, limit: 12, total: data.data.length, totalPages: 1 },
  };
}

/** Fetches full event details, categories, organiser summary, and ticket tiers. */
export async function getEventDetailApi(eventId: number): Promise<EventDetail> {
  const { data } = await apiClient.get<ApiSuccessResponse<EventDetail>>(`/events/${eventId}`);
  return data.data;
}

/** Fetches events owned by the currently signed-in organiser. */
export async function listMyEventsApi(params: {
  q?: string;
  status?: EventStatus | '';
  page?: number;
  limit?: number;
}): Promise<{ items: ManagedEvent[]; meta: PaginationMeta }> {
  const cleanParams: Record<string, string | number> = {};
  if (params.q) cleanParams.q = params.q;
  if (params.status) cleanParams.status = params.status;
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;

  const { data } = await apiClient.get<ApiSuccessResponse<ManagedEvent[]>>('/events/mine', {
    params: cleanParams,
  });
  return {
    items: data.data,
    meta: data.meta ?? { page: 1, limit: 12, total: data.data.length, totalPages: 1 },
  };
}

/** Creates a new draft event. */
export async function createEventApi(payload: CreateEventPayload): Promise<EventDetail> {
  const { data } = await apiClient.post<ApiSuccessResponse<EventDetail>>('/events', payload);
  return data.data;
}

/** Updates an existing event's metadata and categories. */
export async function updateEventApi(
  eventId: number,
  payload: UpdateEventPayload,
): Promise<EventDetail> {
  const { data } = await apiClient.patch<ApiSuccessResponse<EventDetail>>(
    `/events/${eventId}`,
    payload,
  );
  return data.data;
}

/** Transitions an event's lifecycle status (draft/published/cancelled/completed). */
export async function updateEventStatusApi(
  eventId: number,
  status: EventStatus,
): Promise<{ event: EventDetail; cancelledReservationsCount: number }> {
  const { data } = await apiClient.patch<
    ApiSuccessResponse<{ event: EventDetail; cancelledReservationsCount: number }>
  >(`/events/${eventId}/status`, { status });
  return data.data;
}

/** Hard-deletes an event (succeeds only when zero reservations exist). */
export async function deleteEventApi(eventId: number): Promise<void> {
  await apiClient.delete(`/events/${eventId}`);
}

/** Adds a ticket tier to an event. */
export async function createTicketTypeApi(
  eventId: number,
  payload: TicketTypePayload,
): Promise<TicketType> {
  const { data } = await apiClient.post<ApiSuccessResponse<TicketType>>(
    `/events/${eventId}/ticket-types`,
    payload,
  );
  return data.data;
}

/** Updates an existing ticket tier (capacity validated transactionally on the backend). */
export async function updateTicketTypeApi(
  eventId: number,
  ticketTypeId: number,
  payload: Partial<TicketTypePayload>,
): Promise<TicketType> {
  const { data } = await apiClient.patch<ApiSuccessResponse<TicketType>>(
    `/events/${eventId}/ticket-types/${ticketTypeId}`,
    payload,
  );
  return data.data;
}

/** Deletes an unused ticket tier from an event. */
export async function deleteTicketTypeApi(eventId: number, ticketTypeId: number): Promise<void> {
  await apiClient.delete(`/events/${eventId}/ticket-types/${ticketTypeId}`);
}

/** Uploads a banner image file to Cloudinary via POST /api/v1/uploads/banner (ADR-011). */
export async function uploadBannerFileApi(file: File): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post<ApiSuccessResponse<{ url: string; publicId: string }>>(
    '/uploads/banner',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );
  return data.data;
}
