import { label } from '../constants.js';

const COLUMNS = [
  { key: 'lastName', title: 'Candidate', sortable: true },
  { key: 'title', title: 'Role', sortable: false },
  { key: 'location', title: 'Location', sortable: false },
  { key: 'yearsOfExperience', title: 'Exp', sortable: true },
  { key: 'status', title: 'Status', sortable: true },
  { key: 'skills', title: 'Skills', sortable: false },
  { key: 'createdAt', title: 'Added', sortable: true },
];

export default function CandidateTable({ items, sort, onSort, onView, onEdit, onDelete }) {
  const [sortKey, dir] = sort.split(',');
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c.key}
                  aria-sort={c.sortable && sortKey === c.key ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                {c.sortable ? (
                  <button className="th-btn" onClick={() => onSort(c.key)}>
                    {c.title}{sortKey === c.key ? (dir === 'asc' ? ' ▲' : ' ▼') : ''}
                  </button>
                ) : c.title}
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id}>
              <td>
                <button className="name" onClick={() => onView(c)}>{c.firstName} {c.lastName}</button>
                <div className="muted">{c.email}</div>
              </td>
              <td>
                <div>{c.currentTitle || '—'}</div>
                <div className="muted">{c.currentCompany || ''}</div>
              </td>
              <td>{c.location || '—'}</td>
              <td>{c.yearsOfExperience} yrs</td>
              <td><span className={`pill status-${c.status}`}>{label(c.status)}</span></td>
              <td className="skills">
                {c.skills.slice(0, 3).map((s) => <span key={s} className="tag">{s}</span>)}
                {c.skills.length > 3 && <span className="tag more">+{c.skills.length - 3}</span>}
              </td>
              <td className="muted">{new Date(c.createdAt).toLocaleDateString()}</td>
              <td className="actions">
                <button className="btn small" onClick={() => onEdit(c)} aria-label={`Edit ${c.firstName} ${c.lastName}`}>Edit</button>
                <button className="btn small danger" onClick={() => onDelete(c)} aria-label={`Delete ${c.firstName} ${c.lastName}`}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
