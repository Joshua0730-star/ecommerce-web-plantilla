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
import { prisma } from "@/lib/prisma"
import type { CartItem } from "@/lib/cart/service"

export interface VariantOption {
  color: string
  size: string
  stock: number
}

export interface ProductVariantsMap {
  [productId: string]: VariantOption[]
}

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

export async function getCartProductsVariants(
  productIds: string[],
): Promise<ProductVariantsMap> {
  if (productIds.length === 0) return {}

  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    select: {
      id: true,
      variants: {
        where: { isActive: true },
        select: {
          color: true,
          size: true,
          inventory: { select: { quantity: true, reserved: true } },
        },
      },
    },
  })

  const map: ProductVariantsMap = {}
  for (const p of products) {
    map[p.id] = p.variants
      .filter((v) => v.color && v.size)
      .map((v) => ({
        color: v.color as string,
        size: v.size as string,
        stock:
          (v.inventory?.quantity ?? 0) - (v.inventory?.reserved ?? 0),
      }))
  }
  return map
}

export async function changeCartItemVariant(params: {
  productId: string
  fromColor: string
  fromSize: string
  toColor: string
  toSize: string
}): Promise<{ success: boolean; items: CartItem[]; error?: string }> {
  const { productId, fromColor, fromSize, toColor, toSize } = params

  if (fromColor === toColor && fromSize === toSize) {
    const { items } = await getCart()
    return { success: true, items }
  }

  const { items: currentItems } = await getCart()
  const sourceItem = currentItems.find(
    (i) =>
      i.productId === productId &&
      i.selectedColor === fromColor &&
      i.selectedSize === fromSize,
  )

  if (!sourceItem) {
    return { success: false, items: currentItems, error: "Item no encontrado" }
  }

  const variant = await prisma.productVariant.findFirst({
    where: {
      productId,
      color: toColor,
      size: toSize,
      isActive: true,
      product: { isActive: true },
    },
    include: { inventory: { select: { quantity: true, reserved: true } } },
  })

  if (!variant) {
    return {
      success: false,
      items: currentItems,
      error: "Esa combinación no está disponible",
    }
  }

  const stock =
    (variant.inventory?.quantity ?? 0) - (variant.inventory?.reserved ?? 0)

  const existingTarget = currentItems.find(
    (i) =>
      i.productId === productId &&
      i.selectedColor === toColor &&
      i.selectedSize === toSize,
  )
  const targetQty = (existingTarget?.quantity ?? 0) + sourceItem.quantity

  if (targetQty > stock) {
    return {
      success: false,
      items: currentItems,
      error: `Stock insuficiente. Disponible: ${stock}`,
    }
  }

  await removeFromCartService(productId, fromColor, fromSize)
  const updated = await addToCartService({
    productId,
    name: sourceItem.name,
    price: sourceItem.price,
    originalPrice: sourceItem.originalPrice,
    image: sourceItem.image,
    selectedColor: toColor,
    selectedSize: toSize,
    quantity: sourceItem.quantity,
    stock,
  })

  revalidatePath("/cart")
  return { success: true, items: updated }
}