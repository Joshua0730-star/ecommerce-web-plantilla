"use client"

import { useEffect, useState } from "react"
import { useApp } from "@/contexts/app-context"
import type { CartItemData } from "@/lib/cart/redis"

interface CartItem extends CartItemData {
  id: string
  rating: number
  reviews: number
  images: string[]
  colors: string[]
  sizes: string[]
  description: string
  category: string
  features: string[]
}

export function CartSync() {
  const { state, dispatch } = useApp()
  const [isSyncing, setIsSyncing] = useState(true)
  const [hasSynced, setHasSynced] = useState(false)

  useEffect(() => {
    if (hasSynced) return

    const syncCart = async () => {
      try {
        const res = await fetch("/api/cart", {
          cache: "no-store",
          next: { revalidate: 0 },
        })

        if (!res.ok) {
          throw new Error("Failed to fetch cart")
        }

        const data = await res.json()
        const serverItems: CartItemData[] = data.items || []

        if (serverItems.length === 0) {
          setIsSyncing(false)
          setHasSynced(true)
          return
        }

        const serverItemsByKey = new Map<string, CartItemData>()
        serverItems.forEach((item) => {
          const key = `${item.productId}-${item.selectedColor}-${item.selectedSize}`
          serverItemsByKey.set(key, item)
        })

        const localItems = state.cart
        const mergedItems: CartItem[] = localItems.map((localItem) => {
          const key = `${localItem.productId}-${localItem.selectedColor}-${localItem.selectedSize}`
          const serverItem = serverItemsByKey.get(key)

          if (serverItem) {
            serverItemsByKey.delete(key)
            return {
              ...localItem,
              price: serverItem.price,
              quantity: serverItem.quantity,
              stock: serverItem.stock,
            }
          }
          return localItem
        })

        serverItemsByKey.forEach((serverItem) => {
          const cartItem: CartItem = {
            ...serverItem,
            id: serverItem.productId,
            productId: serverItem.productId,
            rating: 0,
            reviews: 0,
            images: serverItem.image ? [serverItem.image] : [],
            colors: [],
            sizes: [],
            description: "",
            category: "",
            features: [],
          }
          mergedItems.push(cartItem)
        })

        if (mergedItems.length > 0) {
          dispatch({ type: "SET_CART", payload: mergedItems })
        }
      } catch (error) {
        console.error("Error syncing cart:", error)
      } finally {
        setIsSyncing(false)
        setHasSynced(true)
      }
    }

    syncCart()
  }, [dispatch, hasSynced, state.cart])

  return null
}