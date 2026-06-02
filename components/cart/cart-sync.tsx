"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/contexts/app-context";
import type { CartItemData } from "@/lib/cart/redis";

export function CartSync() {
  const { state, dispatch } = useApp();
  const hasSynced = useRef(false);

  useEffect(() => {
    if (hasSynced.current) return;
    hasSynced.current = true;

    const syncCart = async () => {
      try {
        const res = await fetch("/api/cart", {
          cache: "no-store",
        });

        if (!res.ok) return;

        const data = await res.json();
        const serverItems: CartItemData[] = data.items || [];

        if (serverItems.length === 0) return;

        const localItems = state.cart;
        if (localItems.length === 0) {
          const mappedItems = serverItems.map((item) => ({
            ...item,
            id: item.productId,
            slug: item.productId,
            rating: 0,
            reviews: 0,
            images: item.image ? [item.image] : [],
            colors: [],
            sizes: [],
            description: "",
            category: "",
            features: [],
            selectedColor: item.selectedColor ?? "",
            selectedSize: item.selectedSize ?? "",
          }));
          dispatch({ type: "SET_CART", payload: mappedItems });
        }
      } catch (error) {
        console.error("Error syncing cart:", error);
      }
    };

    syncCart();
  }, [dispatch, state.cart]);

  return null;
}
