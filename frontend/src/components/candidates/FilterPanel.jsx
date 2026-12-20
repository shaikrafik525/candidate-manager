import { CANDIDATE_STATUSES } from '../../constants/candidateStatus.js';
import { formatStatus } from '../../utils/formatters.js';
import Icon from '../common/Icon.jsx';

export default function FilterPanel({ filters, activeFilterCount, onChange, onClear }) {
  const setField = (field, value) => onChange({ ...filters, [field]: value });
  const textInput = (field) => ({ value: filters[field], onChange: (event) => setField(field, event.target.value) });

  const toggleStatus = (status) => {
    const isSelected = filters.statuses.includes(status);
    setField('statuses', isSelected ? filters.statuses.filter((s) => s !== status) : [...filters.statuses, status]);
  };

  return (
    <aside className="card filters" aria-label="Filters">
      <div className="filters-head">
        <h2><Icon name="filter" size={16} /> Filters {activeFilterCount > 0 && <span className="badge-count">{activeFilterCount}</span>}</h2>
        <button className="link" onClick={onClear} disabled={activeFilterCount === 0}>Clear all</button>
      </div>

      <fieldset>
        <legend>Status</legend>
        <div className="chips">
          {CANDIDATE_STATUSES.map((status) => {
            const isSelected = filters.statuses.includes(status);
            return (
              <button
                key={status}
                type="button"
                className={`chip ${isSelected ? 'on' : ''}`}
                aria-pressed={isSelected}
                onClick={() => toggleStatus(status)}
              >
                {formatStatus(status)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label>Skills <small>(comma separated)</small>
        <input {...textInput('skills')} placeholder="java, react" />
      </label>
      <div className="seg" role="radiogroup" aria-label="Skill match mode">
        {['ALL', 'ANY'].map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={filters.skillMatch === mode}
            className={filters.skillMatch === mode ? 'on' : ''}
            onClick={() => setField('skillMatch', mode)}
          >
            Match {mode.toLowerCase()}
          </button>
        ))}
      </div>

      <label>Location
        <input {...textInput('location')} placeholder="e.g. Bangalore" />
      </label>
      <label>Company
        <input {...textInput('company')} placeholder="e.g. Amazon" />
      </label>

      <div className="row2">
        <label>Min exp (yrs)
          <input type="number" min="0" max="60" {...textInput('minExperience')} />
        </label>
        <label>Max exp (yrs)
          <input type="number" min="0" max="60" {...textInput('maxExperience')} />
        </label>
      </div>

      <label>Max expected salary
        <input type="number" min="0" {...textInput('maxExpectedSalary')} />
      </label>

      <div className="row2">
        <label>Added from
          <input type="date" {...textInput('createdFrom')} />
        </label>
        <label>Added to
          <input type="date" {...textInput('createdTo')} />
        </label>
      </div>
    </aside>
  );
}
