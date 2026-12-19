import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiError } from '../../api/httpClient.js';
import CandidateForm from './CandidateForm.jsx';

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Ada' } });
  fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Lovelace' } });
  fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'ada@example.com' } });
}

const submitButton = () => screen.getByRole('button', { name: /create candidate/i });

describe('CandidateForm', () => {
  it('shows validation errors and does not save invalid data', () => {
    const onSave = vi.fn();
    render(<CandidateForm onSave={onSave} onClose={() => {}} />);

    fireEvent.click(submitButton());

    expect(screen.getByText('First name is required')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('sends a clean payload when the form is valid', async () => {
    const onSave = vi.fn().mockResolvedValue();
    render(<CandidateForm onSave={onSave} onClose={() => {}} />);

    fillRequiredFields();
    fireEvent.click(submitButton());

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({ firstName: 'Ada', email: 'ada@example.com', phone: null });
  });

  it('shows field errors returned by the server, e.g. a duplicate email', async () => {
    const onSave = vi.fn().mockRejectedValue(new ApiError(409, { detail: 'dup', errors: { email: 'already in use' } }));
    render(<CandidateForm onSave={onSave} onClose={() => {}} />);

    fillRequiredFields();
    fireEvent.click(submitButton());

    expect(await screen.findByText('already in use')).toBeInTheDocument();
  });

  it('shows a general message when the server error has no field details', async () => {
    const onSave = vi.fn().mockRejectedValue(new ApiError(0, { detail: 'Cannot reach the server.' }));
    render(<CandidateForm onSave={onSave} onClose={() => {}} />);

    fillRequiredFields();
    fireEvent.click(submitButton());

    expect(await screen.findByText('Cannot reach the server.')).toBeInTheDocument();
  });
});
