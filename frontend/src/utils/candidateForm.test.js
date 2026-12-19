import {
  EMPTY_CANDIDATE_FORM,
  candidateToFormValues,
  formValuesToPayload,
  validateCandidateForm,
} from './candidateForm.js';

const validValues = { ...EMPTY_CANDIDATE_FORM, firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' };

describe('validateCandidateForm', () => {
  it('accepts a valid candidate', () => {
    expect(validateCandidateForm(validValues)).toEqual({});
  });

  it('reports every invalid field', () => {
    const errors = validateCandidateForm({
      ...validValues,
      firstName: ' ',
      email: 'nope',
      phone: 'abc',
      yearsOfExperience: '99',
      expectedSalary: '-5',
    });
    expect(Object.keys(errors).sort()).toEqual(['email', 'expectedSalary', 'firstName', 'phone', 'yearsOfExperience']);
  });

  it('limits the number and length of skills', () => {
    const tooMany = Array.from({ length: 31 }, (_, i) => `s${i}`).join(',');
    expect(validateCandidateForm({ ...validValues, skills: tooMany }).skills).toMatch(/at most 30/i);
    expect(validateCandidateForm({ ...validValues, skills: 'x'.repeat(51) }).skills).toMatch(/50 characters/);
  });
});

describe('formValuesToPayload', () => {
  it('trims text, turns empty optional fields into null and parses numbers and skills', () => {
    const payload = formValuesToPayload(
      { ...validValues, firstName: ' Ada ', phone: '', yearsOfExperience: '5', expectedSalary: '1000', skills: 'java, sql' },
      null,
    );
    expect(payload).toMatchObject({
      firstName: 'Ada', phone: null, yearsOfExperience: 5, expectedSalary: 1000, skills: ['java', 'sql'], version: null,
    });
  });

  it('sends the version of the candidate being edited', () => {
    expect(formValuesToPayload(validValues, { version: 4 }).version).toBe(4);
  });
});

describe('candidateToFormValues', () => {
  it('converts an API candidate to form strings and replaces nulls with empty strings', () => {
    const values = candidateToFormValues({
      ...validValues, phone: null, yearsOfExperience: 7, expectedSalary: null, status: 'OFFER', skills: ['java', 'sql'],
    });
    expect(values).toMatchObject({ phone: '', yearsOfExperience: '7', expectedSalary: '', status: 'OFFER', skills: 'java, sql' });
  });
});
