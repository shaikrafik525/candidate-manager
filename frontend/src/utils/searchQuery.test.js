import { EMPTY_FILTERS } from '../constants/searchDefaults.js';
import { buildSearchQuery, countActiveFilters } from './searchQuery.js';

describe('buildSearchQuery', () => {
  it('leaves out empty filters but always sends page, size and sort', () => {
    expect(buildSearchQuery(EMPTY_FILTERS, 0, 20, 'createdAt,desc')).toBe('page=0&size=20&sort=createdAt%2Cdesc');
  });

  it('sends every filter the user has chosen', () => {
    const filters = {
      ...EMPTY_FILTERS,
      searchText: ' alice ',
      statuses: ['NEW', 'OFFER'],
      skills: 'java, react ,',
      skillMatch: 'ANY',
      location: 'Pune',
      minExperience: '2',
      maxExperience: '9',
      createdFrom: '2025-01-01',
    };
    const params = new URLSearchParams(buildSearchQuery(filters, 1, 10, 'lastName,asc'));

    expect(params.get('q')).toBe('alice');
    expect(params.get('status')).toBe('NEW,OFFER');
    expect(params.get('skills')).toBe('java,react');
    expect(params.get('skillMatch')).toBe('ANY');
    expect(params.get('location')).toBe('Pune');
    expect(params.get('minExperience')).toBe('2');
    expect(params.get('maxExperience')).toBe('9');
    expect(params.get('createdFrom')).toBe('2025-01-01');
    expect(params.get('page')).toBe('1');
    expect(params.get('sort')).toBe('lastName,asc');
  });

  it('does not send the match mode when no skills are given', () => {
    const params = new URLSearchParams(buildSearchQuery({ ...EMPTY_FILTERS, skillMatch: 'ANY' }, 0, 20, 'x'));
    expect(params.has('skillMatch')).toBe(false);
  });
});

describe('countActiveFilters', () => {
  it('is zero when nothing is selected, ignoring search text and match mode', () => {
    expect(countActiveFilters({ ...EMPTY_FILTERS, searchText: 'abc', skillMatch: 'ANY' })).toBe(0);
  });

  it('counts each filter that has a value', () => {
    expect(countActiveFilters({ ...EMPTY_FILTERS, statuses: ['NEW'], location: 'Pune', minExperience: '3' })).toBe(3);
  });
});
