import { PAGE_SIZE_OPTIONS } from '../../constants/searchDefaults.js';

export default function Pagination({ page, pageSize, totalPages, totalElements, onPageChange, onPageSizeChange }) {
  const firstRow = totalElements === 0 ? 0 : page * pageSize + 1;
  const lastRow = Math.min((page + 1) * pageSize, totalElements);
  const isFirstPage = page === 0;
  const isLastPage = page + 1 >= totalPages;

  return (
    <div className="pagination">
      <span className="muted">{firstRow}–{lastRow} of {totalElements}</span>
      <div className="pager">
        <label className="inline">Rows
          <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
            {PAGE_SIZE_OPTIONS.map((size) => <option key={size}>{size}</option>)}
          </select>
        </label>
        <button className="btn small" disabled={isFirstPage} onClick={() => onPageChange(page - 1)}>‹ Prev</button>
        <span>Page {totalPages === 0 ? 0 : page + 1} / {totalPages}</span>
        <button className="btn small" disabled={isLastPage} onClick={() => onPageChange(page + 1)}>Next ›</button>
      </div>
    </div>
  );
}
