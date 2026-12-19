export const STATUSES = ['NEW', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'];

export const EMPTY_FILTERS = {
  q: '',
  status: [],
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

export const label = (s) => s.charAt(0) + s.slice(1).toLowerCase();
