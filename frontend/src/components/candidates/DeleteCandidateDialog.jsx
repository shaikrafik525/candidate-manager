import Modal from '../common/Modal.jsx';

export default function DeleteCandidateDialog({ candidate, onConfirm, onCancel }) {
  return (
    <Modal title="Delete candidate?" onClose={onCancel}>
      <p>
        This permanently removes <strong>{candidate.firstName} {candidate.lastName}</strong> ({candidate.email}).
        This cannot be undone.
      </p>
      <footer>
        <button className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn danger solid" onClick={onConfirm}>Delete</button>
      </footer>
    </Modal>
  );
}
