"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import {
  getCart,
  addToCart as addToCartService,
  removeFromCart as removeFromCartService,
  updateItemQuantity as updateItemQuantityService,
  clearCart as clearCartService,
  syncCartToDatabase,
  linkCartToUser,
  getCartTotal,
} from "@/lib/cart/service"
import { getCurrentUserFromCookies } from "@/lib/auth"
import type { CartItem } from "@/lib/cart/service"

export async function getCartItems(): Promise<CartItem[]> {
  const { items } = await getCart()
  return items
}

export async function getCartSessionId(): Promise<string> {
  const { sessionId } = await getCart()
  return sessionId
}

export async function addToCart(item: {
  productId: string
  name: string
  price: number
  originalPrice?: number
  image: string
  selectedColor: string
  selectedSize: string
  quantity: number
  stock: number
}): Promise<CartItem[]> {
  const items = await addToCartService(item)
  revalidatePath("/cart")
  revalidatePath("/")
  return items
}

export async function removeFromCart(
  productId: string,
  color: string,
  size: string,
): Promise<CartItem[]> {
  const items = await removeFromCartService(productId, color, size)
  revalidatePath("/cart")
  revalidatePath("/")
  return items
}

export async function updateItemQuantity(
  productId: string,
  color: string,
  size: string,
  quantity: number,
): Promise<CartItem[]> {
  const items = await updateItemQuantityService(productId, color, size, quantity)
  revalidatePath("/cart")
  return items
}

export async function clearCart(): Promise<void> {
  await clearCartService()
  revalidatePath("/cart")
  revalidatePath("/")
}

export async function checkoutAuthCheck(): Promise<void> {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    redirect("/login?redirect=/checkout")
  }
}

export async function linkCart(): Promise<void> {
  await linkCartToUser()
}

export async function syncCart(): Promise<void> {
  await syncCartToDatabase()
}

export async function calculateCartTotal(): Promise<number> {
  return getCartTotal()
}