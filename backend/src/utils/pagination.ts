/**
 * Pagination envelope utilities matching ADR-016 page-based pagination conventions.
 */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Calculates offset and builds the standard collection response meta object.
 */
export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

/**
 * Computes SQL OFFSET from 1-indexed page and limit.
 */
export function calculateOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}
