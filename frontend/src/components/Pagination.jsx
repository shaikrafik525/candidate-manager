export default function Pagination({ page, totalPages, totalElements, size, onPage, onSize }) {
  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);
  return (
    <div className="pagination">
      <span className="muted">{from}–{to} of {totalElements}</span>
      <div className="pager">
        <label className="inline">Rows
          <select value={size} onChange={(e) => onSize(Number(e.target.value))}>
            {[10, 20, 50, 100].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button className="btn small" disabled={page === 0} onClick={() => onPage(page - 1)}>‹ Prev</button>
        <span>Page {totalPages === 0 ? 0 : page + 1} / {totalPages}</span>
        <button className="btn small" disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)}>Next ›</button>
      </div>
    </div>
  );
}
