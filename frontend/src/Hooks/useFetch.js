import { useCallback, useEffect, useState } from "react";

// Ambil data dari API: { data, loading, error, reload }.
// `fetcher` harus fungsi yang mengembalikan Promise; `deps` memicu ambil ulang saat berubah.
const useFetch = (fetcher, deps = []) => {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetcher()
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ data: null, loading: false, error }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true }));
    setVersion((value) => value + 1);
  }, []);

  return { ...state, reload };
};

export default useFetch;
