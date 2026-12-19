const BASE = import.meta.env.VITE_API_BASE || '/api/v1/candidates';

export class ApiError extends Error {
  constructor(status, problem) {
    super(problem?.detail || `Request failed (${status})`);
    this.status = status;
    this.title = problem?.title;
    this.fieldErrors = problem?.errors || {};
  }
}

async function request(path = '', options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError(0, { detail: 'Cannot reach the server. Is the backend running?' });
  }
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body);
  return body;
}

/** Turns the UI filter state into query parameters; empty values are omitted. */
export function toQuery(filters, page, size, sort) {
  const p = new URLSearchParams();
  const add = (k, v) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') p.set(k, String(v).trim());
  };
  add('q', filters.q);
  if (filters.status.length) p.set('status', filters.status.join(','));
  const skills = filters.skills.split(',').map((s) => s.trim()).filter(Boolean);
  if (skills.length) {
    p.set('skills', skills.join(','));
    p.set('skillMatch', filters.skillMatch);
  }
  add('location', filters.location);
  add('company', filters.company);
  add('minExperience', filters.minExperience);
  add('maxExperience', filters.maxExperience);
  add('maxExpectedSalary', filters.maxExpectedSalary);
  add('createdFrom', filters.createdFrom);
  add('createdTo', filters.createdTo);
  p.set('page', page);
  p.set('size', size);
  p.set('sort', sort);
  return p.toString();
}

export const api = {
  search: (filters, page, size, sort) => request('?' + toQuery(filters, page, size, sort)),
  get: (id) => request(`/${id}`),
  create: (data) => request('', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/${id}`, { method: 'DELETE' }),
};
