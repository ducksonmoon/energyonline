"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type MySizesState = {
  sizes: string[];
  toggle: (size: string) => void;
  clear: () => void;
};

/** The shopper's own sizes. Kept in the browser, so the shop opens in their size next time. */
export const useMySizes = create<MySizesState>()(
  persist(
    (set) => ({
      sizes: [],
      toggle: (size) =>
        set((s) => ({ sizes: s.sizes.includes(size) ? s.sizes.filter((x) => x !== size) : [...s.sizes, size] })),
      clear: () => set({ sizes: [] }),
    }),
    { name: "energy-my-sizes", version: 1 }
  )
);

type ShopUiState = {
  /** The list has been open in this visit, so going back from a product returns to it. */
  listVisited: boolean;
  visitList: () => void;
  cartOpen: boolean;
  /** Short confirmation at the bottom of the screen; the key restarts its timer when the text repeats. */
  notice: { text: string; key: number } | null;
  setCartOpen: (open: boolean) => void;
  notify: (text: string) => void;
  dismiss: () => void;
};

export const useShopUi = create<ShopUiState>()((set) => ({
  listVisited: false,
  visitList: () => set({ listVisited: true }),
  cartOpen: false,
  notice: null,
  setCartOpen: (cartOpen) => set({ cartOpen, notice: null }),
  notify: (text) => set((s) => ({ notice: { text, key: (s.notice?.key ?? 0) + 1 } })),
  dismiss: () => set({ notice: null }),
}));
