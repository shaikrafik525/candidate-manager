import { parseCommaList } from './formatters.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

export const EMPTY_CANDIDATE_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  currentTitle: '',
  currentCompany: '',
  location: '',
  yearsOfExperience: '0',
  expectedSalary: '',
  status: 'NEW',
  skills: '',
  notes: '',
};

/** Candidate from the API -> string values for the form inputs. */
export function candidateToFormValues(candidate) {
  const values = { ...EMPTY_CANDIDATE_FORM };
  for (const key of Object.keys(values)) {
    if (candidate[key] !== null && candidate[key] !== undefined) values[key] = String(candidate[key]);
  }
  values.skills = candidate.skills.join(', ');
  return values;
}

/** Form values -> request body for POST / PUT. Empty optional fields become null. */
export function formValuesToPayload(values, existingCandidate) {
  const textOrNull = (text) => text.trim() || null;
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
    phone: textOrNull(values.phone),
    currentTitle: textOrNull(values.currentTitle),
    currentCompany: textOrNull(values.currentCompany),
    location: textOrNull(values.location),
    yearsOfExperience: Number(values.yearsOfExperience),
    expectedSalary: values.expectedSalary === '' ? null : Number(values.expectedSalary),
    status: values.status,
    skills: parseCommaList(values.skills),
    notes: textOrNull(values.notes),
    // lets the server detect that someone else edited the record in the meantime
    version: existingCandidate ? existingCandidate.version : null,
  };
}

/**
 * Quick checks for instant feedback while typing. The server repeats them all and stays the authority.
 * Returns an object like { email: 'Enter a valid email address' }; empty object means valid.
 */
export function validateCandidateForm(values) {
  const errors = {};

  if (!values.firstName.trim()) errors.firstName = 'First name is required';
  if (!values.lastName.trim()) errors.lastName = 'Last name is required';

  if (!values.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address';

  if (values.phone.trim() && !PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'Enter a valid phone number';
  }

  const years = Number(values.yearsOfExperience);
  if (values.yearsOfExperience === '' || !Number.isInteger(years) || years < 0 || years > 60) {
    errors.yearsOfExperience = 'Whole number between 0 and 60';
  }

  if (values.expectedSalary !== '' && !(Number(values.expectedSalary) >= 0)) {
    errors.expectedSalary = 'Must be 0 or more';
  }

  const skills = parseCommaList(values.skills);
  if (skills.length > 30) errors.skills = 'At most 30 skills';
  else if (skills.some((skill) => skill.length > 50)) errors.skills = 'Each skill must be 50 characters or fewer';

  return errors;
}
