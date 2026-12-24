"use client";
import { useCallback, useEffect, useState } from "react";
import { DEMO_DATA, demoRequest } from "@/lib/demo";

export class ApiError extends Error {
  constructor(public status: number, message: string, public body: Record<string, unknown> = {}) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  if (DEMO_DATA) {
    const res = await demoRequest("cohort", path, method, body);
    const data = (res.body ?? {}) as Record<string, string>;
    if (res.status >= 400) throw new ApiError(res.status, data.message || "Something went wrong", data);
    return data as T;
  }
  const res = await fetch(`/cohort-api${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message || "Could not reach the server", data);
  return data as T;
}

export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const reload = useCallback(() => {
    if (path === null) return;
    api<T>(path)
      .then((d) => { setData(d); setError(null); })
      .catch((e) => setError(e));
  }, [path]);
  useEffect(() => { setData(null); reload(); }, [reload]);
  return { data, error, reload };
}

// Runs a change and keeps its error message where the screen can show it.
export function useAction() {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  async function run<T = unknown>(path: string, method: string, body: unknown): Promise<T | null> {
    setBusy(true); setProblem("");
    try { return await api<T>(path, method, body); }
    catch (e) { setProblem((e as Error).message); return null; }
    finally { setBusy(false); }
  }
  return { run, problem, busy, setProblem };
}
