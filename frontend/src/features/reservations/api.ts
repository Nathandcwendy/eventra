/**
 * Reservations and check-in API client functions.
 */

import { apiClient } from '@/lib/apiClient';
import type {
  ApiSuccessResponse,
  EventReservationsSummary,
  PaginationMeta,
  Reservation,
  ReservationStatus,
} from '@/lib/types';

/** Atomically reserves 1..10 tickets for a ticket tier. */
export async function createReservationApi(payload: {
  ticketTypeId: number;
  quantity: number;
}): Promise<Reservation> {
  const { data } = await apiClient.post<ApiSuccessResponse<Reservation>>('/reservations', payload);
  return data.data;
}

/** Lists the signed-in user's booking history. */
export async function listMyReservationsApi(params: {
  timeframe?: 'upcoming' | 'past' | 'all';
  status?: ReservationStatus | '';
  page?: number;
  limit?: number;
}): Promise<{ items: Reservation[]; meta: PaginationMeta }> {
  const cleanParams: Record<string, string | number> = {};
  if (params.timeframe) cleanParams.timeframe = params.timeframe;
  if (params.status) cleanParams.status = params.status;
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;

  const { data } = await apiClient.get<ApiSuccessResponse<Reservation[]>>('/reservations/mine', {
    params: cleanParams,
  });
  return {
    items: data.data,
    meta: data.meta ?? { page: 1, limit: 12, total: data.data.length, totalPages: 1 },
  };
}

/** Cancels a confirmed booking before event start and restores availability. */
export async function cancelReservationApi(reservationId: number): Promise<Reservation> {
  const { data } = await apiClient.patch<ApiSuccessResponse<Reservation>>(
    `/reservations/${reservationId}/cancel`,
  );
  return data.data;
}

/** Lists attendee reservations and sales summary for an organiser's event. */
export async function listEventReservationsApi(
  eventId: number,
  params: {
    status?: ReservationStatus | '';
    ticketTypeId?: number | '';
    q?: string;
    page?: number;
    limit?: number;
  },
): Promise<{
  summary: EventReservationsSummary;
  reservations: Reservation[];
  meta: PaginationMeta;
}> {
  const cleanParams: Record<string, string | number> = {};
  if (params.status) cleanParams.status = params.status;
  if (params.ticketTypeId) cleanParams.ticketTypeId = params.ticketTypeId;
  if (params.q) cleanParams.q = params.q;
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;

  const { data } = await apiClient.get<
    ApiSuccessResponse<{
      summary: EventReservationsSummary;
      reservations: Reservation[];
    }>
  >(`/events/${eventId}/reservations`, { params: cleanParams });

  return {
    summary: data.data.summary,
    reservations: data.data.reservations,
    meta: data.meta ?? {
      page: 1,
      limit: 12,
      total: data.data.reservations.length,
      totalPages: 1,
    },
  };
}

/** Marks a confirmed reservation as checked_in. */
export async function checkInReservationApi(
  eventId: number,
  reservationId: number,
): Promise<Reservation> {
  const { data } = await apiClient.patch<ApiSuccessResponse<Reservation>>(
    `/events/${eventId}/reservations/${reservationId}/check-in`,
  );
  return data.data;
}
