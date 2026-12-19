import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api.js';
import { EMPTY_FILTERS } from './constants.js';
import FilterPanel from './components/FilterPanel.jsx';
import CandidateTable from './components/CandidateTable.jsx';
import CandidateForm from './components/CandidateForm.jsx';
import CandidateDetail from './components/CandidateDetail.jsx';
import Pagination from './components/Pagination.jsx';
import Modal from './components/Modal.jsx';

function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const countActive = (f) =>
  Object.entries(f).filter(([k, v]) => k !== 'q' && k !== 'skillMatch' && (Array.isArray(v) ? v.length : String(v).trim() !== '')).length;

export default function App() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [sort, setSort] = useState('createdAt,desc');
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null); // {type: 'create'|'edit'|'view'|'delete', candidate?}
  const [reload, setReload] = useState(0);
  const latest = useRef(0);

  const debounced = useDebounced(filters, 300); // don't hit the API on every keystroke

  useEffect(() => {
    const ticket = ++latest.current;
    setLoading(true);
    api.search(debounced, page, size, sort)
      .then((res) => {
        if (ticket !== latest.current) return; // a newer request superseded this one
        setData(res);
        setError('');
        if (res.totalPages > 0 && page >= res.totalPages) setPage(res.totalPages - 1);
      })
      .catch((e) => ticket === latest.current && setError(e.message))
      .finally(() => ticket === latest.current && setLoading(false));
  }, [debounced, page, size, sort, reload]);

  const notify = useCallback((text, kind = 'ok') => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const changeFilters = (f) => { setFilters(f); setPage(0); };
  const toggleSort = (key) => {
    const [k, d] = sort.split(',');
    setSort(k === key ? `${key},${d === 'asc' ? 'desc' : 'asc'}` : `${key},asc`);
    setPage(0);
  };

  async function save(payload) {
    if (modal.type === 'edit') {
      await api.update(modal.candidate.id, payload);
      notify('Candidate updated');
    } else {
      await api.create(payload);
      notify('Candidate created');
    }
    setModal(null);
    setReload((n) => n + 1);
  }

  async function confirmDelete() {
    try {
      await api.remove(modal.candidate.id);
      notify('Candidate deleted');
      setReload((n) => n + 1);
    } catch (e) {
      // already deleted elsewhere is effectively success; anything else is reported
      if (e instanceof ApiError && e.status === 404) setReload((n) => n + 1);
      notify(e.message, 'error');
    }
    setModal(null);
  }

  const activeCount = countActive(filters);

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Candidate Manager</h1>
          <p className="muted">{data.totalElements} candidate{data.totalElements === 1 ? '' : 's'}</p>
        </div>
        <button className="btn primary" onClick={() => setModal({ type: 'create' })}>＋ Add candidate</button>
      </header>

      <div className="layout">
        <FilterPanel filters={filters} onChange={changeFilters} activeCount={activeCount}
                     onClear={() => changeFilters({ ...EMPTY_FILTERS, q: filters.q })} />

        <main>
          <div className="card searchbar">
            <input type="search" aria-label="Search candidates" value={filters.q}
                   onChange={(e) => changeFilters({ ...filters, q: e.target.value })}
                   placeholder="Search by name, email, title, company, location or skill…" />
          </div>

          {error && (
            <div className="banner error" role="alert">
              {error} <button className="link" onClick={() => setReload((n) => n + 1)}>Retry</button>
            </div>
          )}

          <div className={`card results ${loading ? 'loading' : ''}`}>
            {data.content.length === 0 && !loading && !error ? (
              <div className="empty">
                <p>No candidates found.</p>
                {(activeCount > 0 || filters.q) && (
                  <button className="btn" onClick={() => changeFilters(EMPTY_FILTERS)}>Reset search &amp; filters</button>
                )}
              </div>
            ) : (
              <CandidateTable items={data.content} sort={sort} onSort={toggleSort}
                              onView={(c) => setModal({ type: 'view', candidate: c })}
                              onEdit={(c) => setModal({ type: 'edit', candidate: c })}
                              onDelete={(c) => setModal({ type: 'delete', candidate: c })} />
            )}
            <Pagination page={page} size={size} totalPages={data.totalPages} totalElements={data.totalElements}
                        onPage={setPage} onSize={(n) => { setSize(n); setPage(0); }} />
          </div>
        </main>
      </div>

      {(modal?.type === 'create' || modal?.type === 'edit') && (
        <CandidateForm candidate={modal.type === 'edit' ? modal.candidate : null} onSubmit={save} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'view' && (
        <CandidateDetail candidate={modal.candidate} onClose={() => setModal(null)}
                         onEdit={(c) => setModal({ type: 'edit', candidate: c })} />
      )}
      {modal?.type === 'delete' && (
        <Modal title="Delete candidate?" onClose={() => setModal(null)}>
          <p>
            This permanently removes <strong>{modal.candidate.firstName} {modal.candidate.lastName}</strong> ({modal.candidate.email}).
            This cannot be undone.
          </p>
          <footer>
            <button className="btn" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn danger solid" onClick={confirmDelete}>Delete</button>
          </footer>
        </Modal>
      )}

      {toast && <div className={`toast ${toast.kind}`} role="status">{toast.text}</div>}
    </div>
  );
}
