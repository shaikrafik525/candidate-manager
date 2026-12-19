import { toQuery } from './api.js';
import { EMPTY_FILTERS } from './constants.js';

describe('toQuery', () => {
  it('omits empty filters and always sends paging + sort', () => {
    expect(toQuery(EMPTY_FILTERS, 0, 20, 'createdAt,desc')).toBe('page=0&size=20&sort=createdAt%2Cdesc');
  });

  it('serialises every active filter', () => {
    const q = new URLSearchParams(toQuery({
      ...EMPTY_FILTERS, q: ' alice ', status: ['NEW', 'OFFER'], skills: 'java, react ,', skillMatch: 'ANY',
      location: 'Pune', minExperience: '2', maxExperience: '9', createdFrom: '2025-01-01',
    }, 1, 10, 'lastName,asc'));
    expect(q.get('q')).toBe('alice');
    expect(q.get('status')).toBe('NEW,OFFER');
    expect(q.get('skills')).toBe('java,react');
    expect(q.get('skillMatch')).toBe('ANY');
    expect(q.get('location')).toBe('Pune');
    expect(q.get('minExperience')).toBe('2');
    expect(q.get('createdFrom')).toBe('2025-01-01');
    expect(q.get('page')).toBe('1');
  });
});
