import Modal from './Modal.jsx';
import { label } from '../constants.js';

const row = (k, v) => (
  <div className="detail-row"><dt>{k}</dt><dd>{v || <span className="muted">—</span>}</dd></div>
);

export default function CandidateDetail({ candidate: c, onClose, onEdit }) {
  return (
    <Modal title={`${c.firstName} ${c.lastName}`} onClose={onClose}>
      <span className={`pill status-${c.status}`}>{label(c.status)}</span>
      <dl className="detail">
        {row('Email', c.email)}
        {row('Phone', c.phone)}
        {row('Title', c.currentTitle)}
        {row('Company', c.currentCompany)}
        {row('Location', c.location)}
        {row('Experience', `${c.yearsOfExperience} years`)}
        {row('Expected salary', c.expectedSalary != null && Number(c.expectedSalary).toLocaleString())}
        {row('Skills', c.skills.length ? c.skills.map((s) => <span key={s} className="tag">{s}</span>) : null)}
        {row('Notes', c.notes)}
        {row('Added', new Date(c.createdAt).toLocaleString())}
        {row('Last updated', new Date(c.updatedAt).toLocaleString())}
      </dl>
      <footer>
        <button className="btn" onClick={onClose}>Close</button>
        <button className="btn primary" onClick={() => onEdit(c)}>Edit</button>
      </footer>
    </Modal>
  );
}
