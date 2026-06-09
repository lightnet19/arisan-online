/**
 * Shared API helper for frontend.
 * Handles auth token injection, response unwrapping, and auto-refresh.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// Token management
const STORAGE_ACCESS_KEY = 'arisan_access_token';
const STORAGE_REFRESH_KEY = 'arisan_refresh_token';

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(STORAGE_ACCESS_KEY);
}

function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(STORAGE_REFRESH_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  window.localStorage.setItem(STORAGE_ACCESS_KEY, accessToken);
  window.localStorage.setItem(STORAGE_REFRESH_KEY, refreshToken);
}

export function clearTokens(): void {
  window.localStorage.removeItem(STORAGE_ACCESS_KEY);
  window.localStorage.removeItem(STORAGE_REFRESH_KEY);
}

export function isLoggedIn(): boolean {
  return !!getAccessToken();
}

/**
 * Core fetch wrapper with auto-refresh on 401.
 */
async function fetchWithAuth<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const accessToken = getAccessToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  // Auto-refresh on 401
  if (res.status === 401 && getRefreshToken()) {
    const refreshToken = getRefreshToken();
    try {
      const refreshRes = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (refreshRes.ok) {
        const refreshBody = await refreshRes.json();
        const newTokens = refreshBody.data || refreshBody;
        setTokens(newTokens.accessToken, newTokens.refreshToken);

        // Retry original request with new token
        headers['Authorization'] = `Bearer ${newTokens.accessToken}`;
        res = await fetch(`${API_BASE}${path}`, {
          ...options,
          headers,
        });
      } else {
        // Refresh failed — clear tokens
        clearTokens();
        // Redirect to login (only in browser)
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        throw new Error('Session expired. Please login again.');
      }
    } catch (err: any) {
      if (err.message !== 'Session expired. Please login again.') {
        clearTokens();
      }
      throw err;
    }
  }

  const body = await res.json();
  if (!res.ok) {
    throw new Error(extractError(body, `Request to ${path} failed`));
  }
  return unwrap<T>(body);
}

/**
 * Unwrap the new backend response format ({ success: true, data: ... }).
 * Falls back to the raw body for backward compatibility.
 */
function unwrap<T>(body: any): T {
  if (body && body.success === true && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
}

/**
 * Extract error message from a response body.
 */
function extractError(body: any, fallback: string): string {
  if (body?.error) return body.error;
  if (body?.message) return body.message;
  return fallback;
}

export async function apiGet<T = any>(path: string): Promise<T> {
  return fetchWithAuth<T>(path, { method: 'GET' });
}

export async function apiPost<T = any>(path: string, body?: unknown): Promise<T> {
  return fetchWithAuth<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function apiPatch<T = any>(path: string, body?: unknown): Promise<T> {
  return fetchWithAuth<T>(path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function apiUpload<T = any>(path: string, formData: FormData): Promise<T> {
  return fetchWithAuth<T>(path, {
    method: 'POST',
    body: formData,
  });
}

export { API_BASE, getAccessToken as getToken };
