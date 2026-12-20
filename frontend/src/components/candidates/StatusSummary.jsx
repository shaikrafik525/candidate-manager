import { CANDIDATE_STATUSES } from '../../constants/candidateStatus.js';
import { formatStatus } from '../../utils/formatters.js';
import Icon from '../common/Icon.jsx';

/** Row of cards showing how many candidates are in each stage. Clicking a stage filters the list by it. */
export default function StatusSummary({ stats, selectedStatuses, onToggleStatus }) {
  return (
    <section className="summary" aria-label="Pipeline overview">
      <div className="summary-card total">
        <span className="summary-icon"><Icon name="users" size={20} /></span>
        <div>
          <strong>{stats ? stats.total : '–'}</strong>
          <span>All candidates</span>
        </div>
      </div>

      {CANDIDATE_STATUSES.map((status) => {
        const isSelected = selectedStatuses.includes(status);
        return (
          <button
            key={status}
            type="button"
            className={`summary-card stage status-${status} ${isSelected ? 'selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onToggleStatus(status)}
          >
            <strong>{stats ? stats.byStatus[status] : '–'}</strong>
            <span>{formatStatus(status)}</span>
          </button>
        );
      })}
    </section>
  );
}
