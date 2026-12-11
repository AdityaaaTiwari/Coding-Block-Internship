import { useEffect, useState } from "react";
import { errorMessage } from "./api";

export default function useRequest(load, revision = 0) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.resolve().then(() => load(signal)).then(
      (data) => { if (!signal.aborted) setResult({ load, revision, data }); },
      (error) => { if (!signal.aborted) setResult({ load, revision, error: errorMessage(error) }); },
    );
    return () => controller.abort();
  }, [load, revision]);
  return result?.load === load && result.revision === revision ? { ...result, loading: false } : { loading: true };
}
