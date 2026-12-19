import { STATUSES, label } from '../constants.js';

export default function FilterPanel({ filters, onChange, onClear, activeCount }) {
  const set = (k, v) => onChange({ ...filters, [k]: v });
  const toggleStatus = (s) =>
    set('status', filters.status.includes(s) ? filters.status.filter((x) => x !== s) : [...filters.status, s]);

  return (
    <aside className="card filters" aria-label="Filters">
      <div className="filters-head">
        <h2>Filters {activeCount > 0 && <span className="badge-count">{activeCount}</span>}</h2>
        <button className="link" onClick={onClear} disabled={activeCount === 0}>Clear all</button>
      </div>

      <fieldset>
        <legend>Status</legend>
        <div className="chips">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className={`chip status-${s} ${filters.status.includes(s) ? 'on' : ''}`}
              aria-pressed={filters.status.includes(s)}
              onClick={() => toggleStatus(s)}
            >
              {label(s)}
            </button>
          ))}
        </div>
      </fieldset>

      <label>Skills <small>(comma separated)</small>
        <input value={filters.skills} onChange={(e) => set('skills', e.target.value)} placeholder="java, react" />
      </label>
      <div className="seg" role="radiogroup" aria-label="Skill match mode">
        {['ALL', 'ANY'].map((m) => (
          <button key={m} type="button" className={filters.skillMatch === m ? 'on' : ''}
                  role="radio" aria-checked={filters.skillMatch === m} onClick={() => set('skillMatch', m)}>
            Match {m.toLowerCase()}
          </button>
        ))}
      </div>

      <label>Location
        <input value={filters.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Bangalore" />
      </label>
      <label>Company
        <input value={filters.company} onChange={(e) => set('company', e.target.value)} placeholder="e.g. Amazon" />
      </label>

      <div className="row2">
        <label>Min exp (yrs)
          <input type="number" min="0" max="60" value={filters.minExperience}
                 onChange={(e) => set('minExperience', e.target.value)} />
        </label>
        <label>Max exp (yrs)
          <input type="number" min="0" max="60" value={filters.maxExperience}
                 onChange={(e) => set('maxExperience', e.target.value)} />
        </label>
      </div>

      <label>Max expected salary
        <input type="number" min="0" value={filters.maxExpectedSalary}
               onChange={(e) => set('maxExpectedSalary', e.target.value)} />
      </label>

      <div className="row2">
        <label>Added from
          <input type="date" value={filters.createdFrom} onChange={(e) => set('createdFrom', e.target.value)} />
        </label>
        <label>Added to
          <input type="date" value={filters.createdTo} onChange={(e) => set('createdTo', e.target.value)} />
        </label>
      </div>
    </aside>
  );
}
