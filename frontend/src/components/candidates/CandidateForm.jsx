import { useState } from 'react';
import { ApiError } from '../../api/httpClient.js';
import { CANDIDATE_STATUSES } from '../../constants/candidateStatus.js';
import {
  EMPTY_CANDIDATE_FORM,
  candidateToFormValues,
  formValuesToPayload,
  validateCandidateForm,
} from '../../utils/candidateForm.js';
import { formatStatus } from '../../utils/formatters.js';
import Modal from '../common/Modal.jsx';

/**
 * Create / edit form. Pass `candidate` to edit, leave it out to create.
 * `onSave(payload)` should return a promise; if it rejects with an ApiError the messages are shown on the form.
 */
export default function CandidateForm({ candidate, onSave, onClose }) {
  const isEditing = Boolean(candidate);
  const [values, setValues] = useState(isEditing ? candidateToFormValues(candidate) : EMPTY_CANDIDATE_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateCandidateForm(values);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSaving(true);
    try {
      await onSave(formValuesToPayload(values, candidate));
    } catch (error) {
      showSaveError(error);
      setIsSaving(false);
    }
  }

  function showSaveError(error) {
    if (!(error instanceof ApiError)) {
      setFormError('Something went wrong. Please try again.');
      return;
    }
    setFieldErrors(error.fieldErrors);
    // field-specific messages are shown next to the inputs; otherwise show the general message
    setFormError(Object.keys(error.fieldErrors).length > 0 ? '' : error.message);
  }

  const renderInput = (field, labelText, inputProps = {}) => (
    <label className={fieldErrors[field] ? 'invalid' : ''}>
      {labelText}
      <input
        value={values[field]}
        onChange={handleChange(field)}
        aria-invalid={Boolean(fieldErrors[field])}
        {...inputProps}
      />
      {fieldErrors[field] && <span className="err" role="alert">{fieldErrors[field]}</span>}
    </label>
  );

  return (
    <Modal title={isEditing ? 'Edit candidate' : 'Add candidate'} onClose={onClose} wide>
      <form onSubmit={handleSubmit} noValidate>
        {formError && <div className="banner error" role="alert">{formError}</div>}

        <div className="grid2">
          {renderInput('firstName', 'First name *', { autoFocus: true, maxLength: 100 })}
          {renderInput('lastName', 'Last name *', { maxLength: 100 })}
          {renderInput('email', 'Email *', { type: 'email', maxLength: 254 })}
          {renderInput('phone', 'Phone', { placeholder: '+91 98765 43210' })}
          {renderInput('currentTitle', 'Current title', { maxLength: 150 })}
          {renderInput('currentCompany', 'Current company', { maxLength: 150 })}
          {renderInput('location', 'Location', { maxLength: 150 })}
          {renderInput('yearsOfExperience', 'Years of experience *', { type: 'number', min: 0, max: 60 })}
          {renderInput('expectedSalary', 'Expected salary', { type: 'number', min: 0 })}
          <label>Status
            <select value={values.status} onChange={handleChange('status')}>
              {CANDIDATE_STATUSES.map((status) => (
                <option key={status} value={status}>{formatStatus(status)}</option>
              ))}
            </select>
          </label>
        </div>

        {renderInput('skills', 'Skills (comma separated)', { placeholder: 'java, spring, sql' })}
        <label>Notes
          <textarea rows="3" maxLength="5000" value={values.notes} onChange={handleChange('notes')} />
        </label>

        <footer>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Create candidate'}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
