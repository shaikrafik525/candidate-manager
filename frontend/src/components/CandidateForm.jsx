import { useState } from 'react';
import Modal from './Modal.jsx';
import { STATUSES, label } from '../constants.js';
import { ApiError } from '../api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;

const blank = {
  firstName: '', lastName: '', email: '', phone: '', currentTitle: '', currentCompany: '', location: '',
  yearsOfExperience: '0', expectedSalary: '', status: 'NEW', skills: '', notes: '',
};

const fromCandidate = (c) => ({
  ...blank,
  ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null && v !== undefined)),
  yearsOfExperience: String(c.yearsOfExperience),
  expectedSalary: c.expectedSalary ?? '',
  skills: c.skills.join(', '),
});

/** Client-side validation mirrors the server rules for instant feedback; the server remains the authority. */
export function validate(v) {
  const e = {};
  if (!v.firstName.trim()) e.firstName = 'First name is required';
  if (!v.lastName.trim()) e.lastName = 'Last name is required';
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address';
  if (v.phone.trim() && !PHONE_RE.test(v.phone.trim())) e.phone = 'Enter a valid phone number';
  const exp = Number(v.yearsOfExperience);
  if (v.yearsOfExperience === '' || !Number.isInteger(exp) || exp < 0 || exp > 60) e.yearsOfExperience = 'Whole number between 0 and 60';
  if (v.expectedSalary !== '' && (Number(v.expectedSalary) < 0 || Number.isNaN(Number(v.expectedSalary)))) e.expectedSalary = 'Must be 0 or more';
  const skills = parseSkills(v.skills);
  if (skills.length > 30) e.skills = 'At most 30 skills';
  if (skills.some((s) => s.length > 50)) e.skills = 'Each skill must be 50 characters or fewer';
  return e;
}

const parseSkills = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

export default function CandidateForm({ candidate, onSubmit, onClose }) {
  const editing = Boolean(candidate);
  const [values, setValues] = useState(editing ? fromCandidate(candidate) : blank);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function submit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    const payload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      currentTitle: values.currentTitle.trim() || null,
      currentCompany: values.currentCompany.trim() || null,
      location: values.location.trim() || null,
      yearsOfExperience: Number(values.yearsOfExperience),
      expectedSalary: values.expectedSalary === '' ? null : Number(values.expectedSalary),
      status: values.status,
      skills: parseSkills(values.skills),
      notes: values.notes.trim() || null,
      version: editing ? candidate.version : null,
    };
    setSaving(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        setFormError(Object.keys(err.fieldErrors).length ? '' : err.message);
      } else {
        setFormError('Unexpected error');
      }
      setSaving(false);
    }
  }

  const field = (k, text, props = {}) => (
    <label className={errors[k] ? 'invalid' : ''}>{text}
      <input value={values[k]} onChange={set(k)} aria-invalid={Boolean(errors[k])} {...props} />
      {errors[k] && <span className="err" role="alert">{errors[k]}</span>}
    </label>
  );

  return (
    <Modal title={editing ? 'Edit candidate' : 'Add candidate'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate>
        {formError && <div className="banner error" role="alert">{formError}</div>}
        <div className="grid2">
          {field('firstName', 'First name *', { autoFocus: true, maxLength: 100 })}
          {field('lastName', 'Last name *', { maxLength: 100 })}
          {field('email', 'Email *', { type: 'email', maxLength: 254 })}
          {field('phone', 'Phone', { placeholder: '+91 98765 43210' })}
          {field('currentTitle', 'Current title', { maxLength: 150 })}
          {field('currentCompany', 'Current company', { maxLength: 150 })}
          {field('location', 'Location', { maxLength: 150 })}
          {field('yearsOfExperience', 'Years of experience *', { type: 'number', min: 0, max: 60 })}
          {field('expectedSalary', 'Expected salary', { type: 'number', min: 0 })}
          <label>Status
            <select value={values.status} onChange={set('status')}>
              {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </select>
          </label>
        </div>
        {field('skills', 'Skills (comma separated)', { placeholder: 'java, spring, sql' })}
        <label>Notes
          <textarea rows="3" maxLength="5000" value={values.notes} onChange={set('notes')} />
        </label>
        <footer>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create candidate'}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
