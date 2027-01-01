"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

/**
 * The part of the address after "?". The pages are cached and rendered without
 * it, so the server's answer is always empty; useSearchParams would take
 * whatever depends on it out of the server-rendered HTML instead.
 */
export function useAddress(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ""
  );
}

/** Changes the address without going anywhere. */
export function replaceAddress(href: string) {
  window.history.replaceState(null, "", href);
  listeners.forEach((listener) => listener());
}
