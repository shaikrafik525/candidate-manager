export const EMPTY_FILTERS = {
  searchText: '',
  statuses: [],
  skills: '',
  skillMatch: 'ALL',
  location: '',
  company: '',
  minExperience: '',
  maxExperience: '',
  maxExpectedSalary: '',
  createdFrom: '',
  createdTo: '',
};

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
export const DEFAULT_SORT = 'createdAt,desc';
export const SEARCH_DEBOUNCE_MS = 300;
