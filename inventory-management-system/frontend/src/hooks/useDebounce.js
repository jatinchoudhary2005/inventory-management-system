import { useEffect, useState } from 'react';

// Waits until the user stops typing before returning the new value (avoids an API call per keystroke).
export default function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
