import { useState } from 'react';
import { candidateApi } from '../api/candidateApi.js';
import CandidateDetail from '../components/candidates/CandidateDetail.jsx';
import CandidateForm from '../components/candidates/CandidateForm.jsx';
import CandidateTable from '../components/candidates/CandidateTable.jsx';
import DeleteCandidateDialog from '../components/candidates/DeleteCandidateDialog.jsx';
import FilterPanel from '../components/candidates/FilterPanel.jsx';
import SearchBar from '../components/candidates/SearchBar.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Pagination from '../components/common/Pagination.jsx';
import Toast from '../components/common/Toast.jsx';
import { useCandidateSearch } from '../hooks/useCandidateSearch.js';
import { useToast } from '../hooks/useToast.js';
import { countActiveFilters } from '../utils/searchQuery.js';

export default function CandidatesPage() {
  const search = useCandidateSearch();
  const { toast, showToast } = useToast();

  // which dialog is open: { type: 'create' | 'edit' | 'view' | 'delete', candidate? }
  const [dialog, setDialog] = useState(null);
  const closeDialog = () => setDialog(null);

  const { result, filters } = search;
  const activeFilterCount = countActiveFilters(filters);
  const hasSearchOrFilters = activeFilterCount > 0 || filters.searchText.trim() !== '';
  const isEmpty = result.content.length === 0 && !search.isLoading && !search.errorMessage;

  async function saveCandidate(payload) {
    if (dialog.type === 'edit') {
      await candidateApi.update(dialog.candidate.id, payload);
      showToast('Candidate updated');
    } else {
      await candidateApi.create(payload);
      showToast('Candidate created');
    }
    closeDialog();
    search.reload();
  }

  async function deleteCandidate() {
    try {
      await candidateApi.remove(dialog.candidate.id);
      showToast('Candidate deleted');
    } catch (error) {
      showToast(error.message, 'error');
    }
    // reload either way: a 404 means someone else already deleted it and the list is stale
    search.reload();
    closeDialog();
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Candidate Manager</h1>
          <p className="muted">
            {result.totalElements} candidate{result.totalElements === 1 ? '' : 's'}
          </p>
        </div>
        <button className="btn primary" onClick={() => setDialog({ type: 'create' })}>＋ Add candidate</button>
      </header>

      <div className="layout">
        <FilterPanel
          filters={filters}
          activeFilterCount={activeFilterCount}
          onChange={search.updateFilters}
          onClear={search.clearFilters}
        />

        <main>
          <SearchBar
            value={filters.searchText}
            onChange={(text) => search.updateFilters({ ...filters, searchText: text })}
          />
          <ErrorBanner message={search.errorMessage} onRetry={search.reload} />

          <div className={`card results ${search.isLoading ? 'loading' : ''}`}>
            {isEmpty ? (
              <div className="empty">
                <p>No candidates found.</p>
                {hasSearchOrFilters && <button className="btn" onClick={search.resetAll}>Reset search &amp; filters</button>}
              </div>
            ) : (
              <CandidateTable
                candidates={result.content}
                sort={search.sort}
                onSort={search.toggleSort}
                onView={(candidate) => setDialog({ type: 'view', candidate })}
                onEdit={(candidate) => setDialog({ type: 'edit', candidate })}
                onDelete={(candidate) => setDialog({ type: 'delete', candidate })}
              />
            )}
            <Pagination
              page={search.page}
              pageSize={search.pageSize}
              totalPages={result.totalPages}
              totalElements={result.totalElements}
              onPageChange={search.setPage}
              onPageSizeChange={search.changePageSize}
            />
          </div>
        </main>
      </div>

      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <CandidateForm
          candidate={dialog.type === 'edit' ? dialog.candidate : null}
          onSave={saveCandidate}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'view' && (
        <CandidateDetail
          candidate={dialog.candidate}
          onClose={closeDialog}
          onEdit={(candidate) => setDialog({ type: 'edit', candidate })}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeleteCandidateDialog candidate={dialog.candidate} onConfirm={deleteCandidate} onCancel={closeDialog} />
      )}

      <Toast toast={toast} />
    </div>
  );
}
