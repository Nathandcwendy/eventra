/**
 * Admin console API calls for platform analytics, category CRUD, and event moderation.
 */

import { apiClient } from '@/lib/apiClient';
import type {
  AdminOverviewMetrics,
  ApiSuccessResponse,
  Category,
  EventStatus,
  ManagedEvent,
  PaginationMeta,
} from '@/lib/types';

/** Fetches platform-wide user, event, ticket, and revenue aggregates. */
export async function getAdminOverviewApi(): Promise<AdminOverviewMetrics> {
  const { data } = await apiClient.get<ApiSuccessResponse<AdminOverviewMetrics>>('/admin/overview');
  return data.data;
}

/** Lists all events across all organisers for admin moderation. */
export async function listAdminEventsApi(params: {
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

  const { data } = await apiClient.get<ApiSuccessResponse<ManagedEvent[]>>('/admin/events', {
    params: cleanParams,
  });
  return {
    items: data.data,
    meta: data.meta ?? { page: 1, limit: 12, total: data.data.length, totalPages: 1 },
  };
}

/** Creates a new category (admin only). */
export async function createCategoryApi(payload: {
  name: string;
  description?: string | null;
}): Promise<Category> {
  const { data } = await apiClient.post<ApiSuccessResponse<Category>>('/categories', payload);
  return data.data;
}

/** Updates an existing category (admin only). */
export async function updateCategoryApi(
  id: number,
  payload: { name?: string; description?: string | null },
): Promise<Category> {
  const { data } = await apiClient.patch<ApiSuccessResponse<Category>>(
    `/categories/${id}`,
    payload,
  );
  return data.data;
}

/** Deletes an unused category (admin only). */
export async function deleteCategoryApi(id: number): Promise<void> {
  await apiClient.delete(`/categories/${id}`);
}
