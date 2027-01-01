"use client";

import { useCallback, useMemo } from "react";
import { replaceAddress, useAddress } from "@/components/storefront/useAddress";
import { parseShopQuery, shopHref, type ShopQuery } from "@/lib/shop";

/** The list's category, sort and search text, kept in the address bar. */
export function useShopQuery(): [ShopQuery, (change: Partial<ShopQuery>) => void] {
  const address = useAddress();
  const update = useCallback((change: Partial<ShopQuery>) => {
    replaceAddress(shopHref({ ...parseShopQuery(window.location.search), ...change }));
  }, []);
  return [useMemo(() => parseShopQuery(address), [address]), update];
}
