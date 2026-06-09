import { Response } from 'express';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T = any> {
  success: true;
  data: T;
  pagination?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

/** Send a success response with data */
export function success<T>(res: Response, data: T, status = 200) {
  const body: ApiSuccessResponse<T> = { success: true, data };
  return res.status(status).json(body);
}

/** Send a success response with paginated list data */
export function successList<T>(
  res: Response,
  data: T[],
  total: number,
  page: number,
  limit: number,
  status = 200
) {
  const body: ApiSuccessResponse<T[]> = {
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / Math.max(limit, 1)),
    },
  };
  return res.status(status).json(body);
}

/** Send an error response */
export function error(res: Response, message: string, status = 400, code?: string) {
  const body: ApiErrorResponse = { success: false, error: message };
  if (code) body.code = code;
  return res.status(status).json(body);
}

/** 401 Unauthorized */
export function unauthorized(res: Response) {
  return error(res, 'Unauthorized', 401, 'UNAUTHORIZED');
}

/** 403 Forbidden */
export function forbidden(res: Response, message = 'Forbidden') {
  return error(res, message, 403, 'FORBIDDEN');
}

/** 404 Not Found */
export function notFound(res: Response, message = 'Resource not found') {
  return error(res, message, 404, 'NOT_FOUND');
}

/** 500 Internal Server Error (hides real error in production) */
export function serverError(res: Response, err?: unknown) {
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : (err instanceof Error ? err.message : 'Internal server error');
  console.error('[ServerError]', err);
  return error(res, message, 500, 'SERVER_ERROR');
}
