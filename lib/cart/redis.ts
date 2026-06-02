import { redis } from "@/lib/redis"
import { randomUUID } from "crypto"

const CART_TTL_SECONDS = 6 * 60 * 60 // 6 hours
const CART_PREFIX = "cart:"

export interface CartItemData {
  productId: string
  name: string
  price: number
  originalPrice?: number
  image: string
  selectedColor: string | null
  selectedSize: string | null
  quantity: number
  stock: number
}

export interface CartData {
  sessionId: string
  userId?: string
  items: CartItemData[]
  updatedAt: number
}

function getCartKey(sessionId: string) {
  return `${CART_PREFIX}${sessionId}`
}

export async function getCart(sessionId: string): Promise<CartData | null> {
  const data = await redis.get<CartData>(getCartKey(sessionId))
  return data
}

export async function setCart(sessionId: string, cart: CartData): Promise<void> {
  await redis.set(getCartKey(sessionId), cart, { ex: CART_TTL_SECONDS })
}

export async function deleteCart(sessionId: string): Promise<void> {
  await redis.del(getCartKey(sessionId))
}

export async function updateCartItem(
  sessionId: string,
  item: CartItemData,
  operation: "add" | "update" | "remove",
): Promise<CartData> {
  const cart = await getCart(sessionId)

  if (!cart) {
    if (operation === "remove") {
      throw new Error("Cart not found")
    }
    const newCart: CartData = {
      sessionId,
      items: [item],
      updatedAt: Date.now(),
    }
    await setCart(sessionId, newCart)
    return newCart
  }

  const existingIndex = cart.items.findIndex(
    (i) =>
      i.productId === item.productId &&
      i.selectedColor === item.selectedColor &&
      i.selectedSize === item.selectedSize,
  )

  if (operation === "remove") {
    if (existingIndex === -1) {
      throw new Error("Item not found in cart")
    }
    cart.items.splice(existingIndex, 1)
  } else if (existingIndex !== -1) {
    if (operation === "add") {
      cart.items[existingIndex].quantity += item.quantity
    } else if (operation === "update") {
      cart.items[existingIndex].quantity = item.quantity
    }
  } else {
    cart.items.push(item)
  }

  cart.updatedAt = Date.now()
  await setCart(sessionId, cart)
  return cart
}

export async function clearCart(sessionId: string): Promise<void> {
  await deleteCart(sessionId)
}

export async function linkCartToUser(
  sessionId: string,
  userId: string,
  existingUserCart?: CartData,
): Promise<CartData> {
  const sessionCart = await getCart(sessionId)
  if (!sessionCart) {
    if (existingUserCart) {
      await setCart(sessionId, { ...existingUserCart, userId })
      return { ...existingUserCart, userId }
    }
    throw new Error("No cart to link")
  }

  if (existingUserCart) {
    const mergedItems = [...existingUserCart.items]
    for (const sessionItem of sessionCart.items) {
      const existingIndex = mergedItems.findIndex(
        (i) =>
          i.productId === sessionItem.productId &&
          i.selectedColor === sessionItem.selectedColor &&
          i.selectedSize === sessionItem.selectedSize,
      )
      if (existingIndex !== -1) {
        mergedItems[existingIndex].quantity += sessionItem.quantity
      } else {
        mergedItems.push(sessionItem)
      }
    }
    const mergedCart: CartData = {
      sessionId,
      userId,
      items: mergedItems,
      updatedAt: Date.now(),
    }
    await setCart(sessionId, mergedCart)
    return mergedCart
  }

  const updatedCart = { ...sessionCart, userId }
  await setCart(sessionId, updatedCart)
  return updatedCart
}

export function generateSessionId(): string {
  return randomUUID().replace(/-/g, "")
}

export const CART_COOKIE_NAME = "cart_session"
export const CART_COOKIE_MAX_AGE = CART_TTL_SECONDS