import { formatDate, formatStatus } from '../../utils/formatters.js';

const MAX_SKILLS_SHOWN = 3;

// `sortKey` is the API field to sort by; columns without one cannot be sorted
const COLUMNS = [
  { title: 'Candidate', sortKey: 'lastName' },
  { title: 'Role' },
  { title: 'Location' },
  { title: 'Experience', sortKey: 'yearsOfExperience' },
  { title: 'Status', sortKey: 'status' },
  { title: 'Skills' },
  { title: 'Added', sortKey: 'createdAt' },
];

function SortableHeader({ column, sort, onSort }) {
  const [sortedBy, direction] = sort.split(',');
  const isSorted = column.sortKey === sortedBy;
  const ariaSort = isSorted ? (direction === 'asc' ? 'ascending' : 'descending') : undefined;
  const arrow = isSorted ? (direction === 'asc' ? ' ▲' : ' ▼') : '';

  return (
    <th aria-sort={ariaSort}>
      {column.sortKey ? (
        <button className="th-btn" onClick={() => onSort(column.sortKey)}>{column.title}{arrow}</button>
      ) : (
        column.title
      )}
    </th>
  );
}

function CandidateRow({ candidate, onView, onEdit, onDelete }) {
  const fullName = `${candidate.firstName} ${candidate.lastName}`;
  const hiddenSkillCount = candidate.skills.length - MAX_SKILLS_SHOWN;

  return (
    <tr>
      <td>
        <button className="name" onClick={() => onView(candidate)}>{fullName}</button>
        <div className="muted">{candidate.email}</div>
      </td>
      <td>
        <div>{candidate.currentTitle || '—'}</div>
        <div className="muted">{candidate.currentCompany}</div>
      </td>
      <td>{candidate.location || '—'}</td>
      <td>{candidate.yearsOfExperience} yrs</td>
      <td><span className={`pill status-${candidate.status}`}>{formatStatus(candidate.status)}</span></td>
      <td className="skills">
        {candidate.skills.slice(0, MAX_SKILLS_SHOWN).map((skill) => <span key={skill} className="tag">{skill}</span>)}
        {hiddenSkillCount > 0 && <span className="tag more">+{hiddenSkillCount}</span>}
      </td>
      <td className="muted">{formatDate(candidate.createdAt)}</td>
      <td className="actions">
        <button className="btn small" onClick={() => onEdit(candidate)} aria-label={`Edit ${fullName}`}>Edit</button>
        <button className="btn small danger" onClick={() => onDelete(candidate)} aria-label={`Delete ${fullName}`}>Delete</button>
      </td>
    </tr>
  );
}

export default function CandidateTable({ candidates, sort, onSort, onView, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {COLUMNS.map((column) => <SortableHeader key={column.title} column={column} sort={sort} onSort={onSort} />)}
            <th />
          </tr>
        </thead>
        <tbody>
          {candidates.map((candidate) => (
            <CandidateRow key={candidate.id} candidate={candidate} onView={onView} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
