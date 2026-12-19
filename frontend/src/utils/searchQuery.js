import { parseCommaList } from './formatters.js';

/**
 * Turns the filter state of the UI into the query string understood by GET /candidates.
 * Empty filters are left out so the URL only contains what the user actually chose.
 */
export function buildSearchQuery(filters, page, size, sort) {
  const params = new URLSearchParams();

  const addIfPresent = (name, value) => {
    const text = String(value ?? '').trim();
    if (text !== '') params.set(name, text);
  };

  addIfPresent('q', filters.searchText);

  if (filters.statuses.length > 0) {
    params.set('status', filters.statuses.join(','));
  }

  const skills = parseCommaList(filters.skills);
  if (skills.length > 0) {
    params.set('skills', skills.join(','));
    params.set('skillMatch', filters.skillMatch);
  }

  addIfPresent('location', filters.location);
  addIfPresent('company', filters.company);
  addIfPresent('minExperience', filters.minExperience);
  addIfPresent('maxExperience', filters.maxExperience);
  addIfPresent('maxExpectedSalary', filters.maxExpectedSalary);
  addIfPresent('createdFrom', filters.createdFrom);
  addIfPresent('createdTo', filters.createdTo);

  params.set('page', page);
  params.set('size', size);
  params.set('sort', sort);
  return params.toString();
}

/** Number of filters the user has switched on (the search text and match mode do not count). */
export function countActiveFilters(filters) {
  const ignored = ['searchText', 'skillMatch'];
  return Object.entries(filters).filter(([name, value]) => {
    if (ignored.includes(name)) return false;
    return Array.isArray(value) ? value.length > 0 : String(value).trim() !== '';
  }).length;
}
