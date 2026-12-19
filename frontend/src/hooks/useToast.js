import { useCallback, useEffect, useRef, useState } from 'react';

const TOAST_DURATION_MS = 3500;

/** Shows one short message at a time; it hides itself after a few seconds. */
export function useToast() {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((text, kind = 'success') => {
    clearTimeout(timerRef.current);
    setToast({ text, kind });
    timerRef.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return { toast, showToast };
}
