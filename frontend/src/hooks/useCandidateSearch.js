import { useCallback, useEffect, useRef, useState } from 'react';
import { candidateApi } from '../api/candidateApi.js';
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  EMPTY_FILTERS,
  SEARCH_DEBOUNCE_MS,
} from '../constants/searchDefaults.js';
import { useDebounce } from './useDebounce.js';

const EMPTY_PAGE = { content: [], totalElements: 0, totalPages: 0 };

/**
 * Owns everything about the candidate list: filters, sorting, paging and loading from the API.
 * The component only has to render what this hook returns.
 */
export function useCandidateSearch() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [result, setResult] = useState(EMPTY_PAGE);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadCounter, setReloadCounter] = useState(0);

  const latestRequestId = useRef(0);

  // wait until the user stops typing before calling the API
  const debouncedFilters = useDebounce(filters, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    const requestId = ++latestRequestId.current;
    const isOutdated = () => requestId !== latestRequestId.current;

    setIsLoading(true);
    candidateApi
      .search(debouncedFilters, page, pageSize, sort)
      .then((data) => {
        if (isOutdated()) return;
        setResult(data);
        setErrorMessage('');
        // e.g. the last row of the last page was deleted
        if (data.totalPages > 0 && page >= data.totalPages) setPage(data.totalPages - 1);
      })
      .catch((error) => {
        if (!isOutdated()) setErrorMessage(error.message);
      })
      .finally(() => {
        if (!isOutdated()) setIsLoading(false);
      });
  }, [debouncedFilters, page, pageSize, sort, reloadCounter]);

  const updateFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    setPage(0);
  }, []);

  const clearFilters = useCallback(() => {
    // keep what is typed in the search box, reset everything else
    setFilters((current) => ({ ...EMPTY_FILTERS, searchText: current.searchText }));
    setPage(0);
  }, []);

  const resetAll = useCallback(() => updateFilters(EMPTY_FILTERS), [updateFilters]);

  const toggleSort = useCallback((column) => {
    setSort((current) => {
      const [currentColumn, direction] = current.split(',');
      if (currentColumn !== column) return `${column},asc`;
      return `${column},${direction === 'asc' ? 'desc' : 'asc'}`;
    });
    setPage(0);
  }, []);

  const changePageSize = useCallback((size) => {
    setPageSize(size);
    setPage(0);
  }, []);

  const reload = useCallback(() => setReloadCounter((count) => count + 1), []);

  return {
    filters, updateFilters, clearFilters, resetAll,
    page, setPage, pageSize, changePageSize,
    sort, toggleSort,
    result, isLoading, errorMessage, reload, refreshKey: reloadCounter,
  };
}
