const API_BASE_URL = import.meta.env.VITE_API_BASE || '/api/v1';

/** Error thrown for any failed API call. Carries the HTTP status and per-field messages from the server. */
export class ApiError extends Error {
  constructor(status, problem) {
    super(problem?.detail || `Request failed (${status})`);
    this.status = status;
    this.title = problem?.title;
    this.fieldErrors = problem?.errors || {};
  }
}

/** Thin wrapper around fetch: JSON in, JSON out, errors normalised to ApiError. */
export async function httpRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError(0, { detail: 'Cannot reach the server. Is the backend running?' });
  }

  if (response.status === 204) return null;

  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, body);
  return body;
}
