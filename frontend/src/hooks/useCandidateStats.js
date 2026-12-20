import { useEffect, useState } from 'react';
import { candidateApi } from '../api/candidateApi.js';

/** Loads the per-status counts; loads again whenever `refreshKey` changes (e.g. after a create or delete). */
export function useCandidateStats(refreshKey) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    candidateApi
      .getStats()
      .then((data) => isCurrent && setStats(data))
      .catch(() => isCurrent && setStats(null)); // the overview is optional; the list shows real errors
    return () => {
      isCurrent = false;
    };
  }, [refreshKey]);

  return stats;
}
