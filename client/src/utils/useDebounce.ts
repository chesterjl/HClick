// client/src/utils/useDebounce.ts

import { useEffect, useState } from 'react';

// Returns `value` after it stops changing for `delay` ms (avoids one API call per keystroke)
export function useDebounce<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
