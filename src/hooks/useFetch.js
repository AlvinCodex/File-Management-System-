import { useCallback, useEffect, useState } from "react";

// Calls an API function on mount and tracks loading and error state.
// `fetcher` must be a stable function (an api function, not an inline arrow).
export default function useFetch(fetcher) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, loading: false, error });
      });

    return () => {
      cancelled = true;
    };
  }, [fetcher, version]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setVersion((v) => v + 1);
  }, []);

  const setData = useCallback((next) => {
    setState((s) => ({ ...s, data: typeof next === "function" ? next(s.data) : next }));
  }, []);

  return { ...state, reload, setData };
}