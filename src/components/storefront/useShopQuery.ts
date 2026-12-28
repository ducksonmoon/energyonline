"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseShopQuery, shopHref, type ShopQuery } from "@/lib/shop";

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
 * The list's category, sort and search text, kept in the address bar. The page
 * itself is cached and rendered unfiltered, so the server's answer is always
 * the empty query; useSearchParams would take the whole list out of the
 * server-rendered HTML instead.
 */
export function useShopQuery(): [ShopQuery, (change: Partial<ShopQuery>) => void] {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ""
  );
  const update = useCallback((change: Partial<ShopQuery>) => {
    window.history.replaceState(null, "", shopHref({ ...parseShopQuery(window.location.search), ...change }));
    listeners.forEach((listener) => listener());
  }, []);
  return [useMemo(() => parseShopQuery(search), [search]), update];
}
