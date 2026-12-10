import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async function (usually an API call) and tracks loading / error / data.
 *   const { data, loading, error, reload } = useFetch(() => api.get('/products'), [deps]);
 * Re-runs whenever a value in `deps` changes. Ignores outdated responses.
 */
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const counter = useRef(0);

  const run = useCallback(async (silent = false) => {
    const id = ++counter.current;
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const result = await fetcherRef.current();
      if (id === counter.current) setState({ data: result, loading: false, error: null });
    } catch (err) {
      if (id === counter.current) setState((s) => ({ data: silent ? s.data : null, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, reload: run };
}
