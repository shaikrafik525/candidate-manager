import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CandidateForm, { validate } from './components/CandidateForm.jsx';
import { ApiError } from './api.js';

const valid = { firstName: 'Ada', lastName: 'L', email: 'ada@x.com', phone: '', yearsOfExperience: '3', expectedSalary: '', skills: 'java' };

describe('validate', () => {
  it('accepts a valid candidate', () => expect(validate(valid)).toEqual({}));
  it('flags required, email, phone, experience and salary problems', () => {
    const e = validate({ ...valid, firstName: ' ', email: 'nope', phone: 'abc', yearsOfExperience: '99', expectedSalary: '-5' });
    expect(Object.keys(e).sort()).toEqual(['email', 'expectedSalary', 'firstName', 'phone', 'yearsOfExperience']);
  });
});

describe('CandidateForm', () => {
  it('shows validation errors and does not submit invalid data', () => {
    const onSubmit = vi.fn();
    render(<CandidateForm onSubmit={onSubmit} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /create candidate/i }));
    expect(screen.getByText('First name is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows server-side field errors (e.g. duplicate email)', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, { detail: 'dup', errors: { email: 'already in use' } }));
    render(<CandidateForm onSubmit={onSubmit} onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Ada' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'L' } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'ada@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: /create candidate/i }));
    await waitFor(() => expect(screen.getByText('already in use')).toBeInTheDocument());
  });
});
