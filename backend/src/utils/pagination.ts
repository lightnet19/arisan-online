export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** Parse pagination query parameters from req.query */
export function parsePagination(query: {
  page?: string;
  limit?: string;
}): PaginationParams {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(query.limit) || DEFAULT_LIMIT));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

/** Build pagination metadata for API response */
export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / Math.max(limit, 1)),
  };
}

/** Apply pagination (LIMIT + OFFSET) to a SQL query's parameter array */
export function applyPagination(
  params: any[],
  pagination: PaginationParams
): { clause: string; params: any[] } {
  return {
    clause: `LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    params: [...params, pagination.limit, pagination.offset],
  };
}
