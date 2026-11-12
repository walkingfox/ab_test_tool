"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Remembers each tab's last query string so switching tabs keeps inputs,
 * and keeps the current tab's inputs mirrored in the URL for sharing.
 */
const lastQuery = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version++;
  listeners.forEach((l) => l());
}

export function useTabQuery(path: string): string {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
    () => 0,
  );
  return lastQuery.get(path) ?? "";
}

export type Codec<T> = {
  /** Parse a query string into state; missing or invalid keys fall back to defaults. */
  parse: (params: URLSearchParams) => T;
  serialize: (state: T) => URLSearchParams;
};

export function useUrlState<T>(path: string, codec: Codec<T>): [T, (next: T) => void] {
  const searchParams = useSearchParams();
  const [state, setState] = useState<T>(() => {
    const fromUrl = searchParams.toString();
    const remembered = lastQuery.get(path);
    const source = fromUrl || remembered || "";
    return codec.parse(new URLSearchParams(source));
  });
  const codecRef = useRef(codec);

  useEffect(() => {
    const qs = codecRef.current.serialize(state).toString();
    lastQuery.set(path, qs);
    emit();
    if (window.location.search.slice(1) !== qs) {
      window.history.replaceState(null, "", `${window.location.pathname}?${qs}`);
    }
  }, [path, state]);

  const update = useCallback((next: T) => setState(next), []);
  return [state, update];
}

/** Read a finite number from params, or the fallback. */
export function num(params: URLSearchParams, key: string, fallback: number): number {
  const raw = params.get(key);
  if (raw === null || raw.trim() === "") return fallback;
  const v = Number(raw);
  return Number.isFinite(v) ? v : fallback;
}

export function pick<T extends string>(
  params: URLSearchParams,
  key: string,
  options: readonly T[],
  fallback: T,
): T {
  const raw = params.get(key) as T | null;
  return raw !== null && options.includes(raw) ? raw : fallback;
}
