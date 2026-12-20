import { formatDateTime, formatExperience, formatNumber, formatStatus } from '../../utils/formatters.js';
import Avatar from '../common/Avatar.jsx';
import Modal from '../common/Modal.jsx';

function DetailRow({ label, children }) {
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd>{children || <span className="muted">—</span>}</dd>
    </div>
  );
}

export default function CandidateDetail({ candidate, onClose, onEdit }) {
  const hasSalary = candidate.expectedSalary !== null && candidate.expectedSalary !== undefined;

  return (
    <Modal title={`${candidate.firstName} ${candidate.lastName}`} onClose={onClose}>
      <div className="detail-head">
        <Avatar firstName={candidate.firstName} lastName={candidate.lastName} size={56} />
        <div>
          <strong>{candidate.currentTitle || 'No title'}</strong>
          <div className="muted">{candidate.currentCompany}</div>
          <span className={`pill status-${candidate.status}`}>{formatStatus(candidate.status)}</span>
        </div>
      </div>

      <dl className="detail">
        <DetailRow label="Email">{candidate.email}</DetailRow>
        <DetailRow label="Phone">{candidate.phone}</DetailRow>
        <DetailRow label="Title">{candidate.currentTitle}</DetailRow>
        <DetailRow label="Company">{candidate.currentCompany}</DetailRow>
        <DetailRow label="Location">{candidate.location}</DetailRow>
        <DetailRow label="Experience">{`${formatExperience(candidate.yearsOfExperience)}`}</DetailRow>
        <DetailRow label="Expected salary">{hasSalary && formatNumber(candidate.expectedSalary)}</DetailRow>
        <DetailRow label="Skills">
          {candidate.skills.length > 0 && candidate.skills.map((skill) => <span key={skill} className="tag">{skill}</span>)}
        </DetailRow>
        <DetailRow label="Notes">{candidate.notes}</DetailRow>
        <DetailRow label="Added">{formatDateTime(candidate.createdAt)}</DetailRow>
        <DetailRow label="Last updated">{formatDateTime(candidate.updatedAt)}</DetailRow>
      </dl>

      <footer>
        <button className="btn" onClick={onClose}>Close</button>
        <button className="btn primary" onClick={() => onEdit(candidate)}>Edit</button>
      </footer>
    </Modal>
  );
}
