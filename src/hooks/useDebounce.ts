import { useEffect, useState } from 'react';

/** Değer değişimini `delayMs` kadar bekletir. Arama kutularında istek sayısını azaltır. */
export function useDebounce<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}
