/**
 * @file useApi.js
 * @description Loads data through an api.js function with loading, error, and reload.
 */
import { useCallback, useEffect, useRef, useState } from "react";

/** Runs an api function whenever dependencies change. */
export const useApi = (fetcher, deps = []) => {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    // Keep existing data visible during refreshes. This prevents expensive table
    // trees from being torn down and recreated on every filter/page change.
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      if (currentRequestId === requestId.current) {
        setData(result?.data ?? result ?? null);
        setMeta(result?.meta ?? null);
      }
    } catch (err) {
      if (currentRequestId === requestId.current) setError(err);
    } finally {
      if (currentRequestId === requestId.current) setIsLoading(false);
    }
  }, deps);

  useEffect(() => {
    reload();
    return () => {
      requestId.current += 1;
    };
  }, [reload]);

  return { data, meta, isLoading, error, reload, setData };
};

export default useApi;
