import { httpRequest } from './httpClient.js';
import { buildSearchQuery } from '../utils/searchQuery.js';

export const candidateApi = {
  search: (filters, page, size, sort) =>
    httpRequest(`/candidates?${buildSearchQuery(filters, page, size, sort)}`),

  getStats: () => httpRequest('/candidates/stats'),

  getById: (id) => httpRequest(`/candidates/${id}`),

  create: (payload) => httpRequest('/candidates', { method: 'POST', body: JSON.stringify(payload) }),

  update: (id, payload) =>
    httpRequest(`/candidates/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  remove: (id) => httpRequest(`/candidates/${id}`, { method: 'DELETE' }),
};
