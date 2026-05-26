import { cookies } from "next/headers"
import {
  getCart as getRedisCart,
  setCart,
  clearCart as clearRedisCart,
  updateCartItem,
  type CartData,
  type CartItemData,
  CART_COOKIE_NAME,
} from "./redis"
import {
  getCartBySession,
  getCartByUser,
  syncCartToDb,
  mergeUserCart,
  convertCartToAbandoned,
  cleanupExpiredCarts,
  type DbCart,
} from "./db"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { normalizeToStripe } from "@/lib/utils/price"

export type CartItem = CartItemData & { id?: string }
export type Cart = CartData | DbCart

const CART_DB_SYNC_INTERVAL_MS = 5 * 60 * 1000 // 5 minutos

async function getSessionIdFromCookies(): Promise<string | null> {
  const store = await cookies()
  return store.get(CART_COOKIE_NAME)?.value || null
}

function getCartKey(item: CartItemData): string {
  return `${item.productId}-${item.selectedColor}-${item.selectedSize}`
}

export async function getCart(): Promise<{
  items: CartItem[]
  sessionId: string
}> {
  const sessionId = await getSessionIdFromCookies()
  if (!sessionId) {
    return { items: [], sessionId: "" }
  }

  let redisCart = null
  try {
    redisCart = await getRedisCart(sessionId)
  } catch {
  }

  if (redisCart) {
    return {
      items: redisCart.items,
      sessionId,
    }
  }

  const user = await getCurrentUserFromCookies()
  if (user) {
    const dbCart = await getCartByUser(user.id)
    if (dbCart) {
      const redisItems = dbCart.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        originalPrice: item.originalPrice,
        image: item.image,
        selectedColor: item.selectedColor,
        selectedSize: item.selectedSize,
        quantity: item.quantity,
        stock: item.stock,
      }))
      try {
        await setCart(sessionId, {
          sessionId,
          userId: user.id,
          items: redisItems,
          updatedAt: Date.now(),
        })
      } catch { }
      return {
        items: dbCart.items,
        sessionId,
      }
    }
  }

  return { items: [], sessionId }
}

export async function addToCart(item: CartItemData): Promise<CartItem[]> {
  let sessionId = await getSessionIdFromCookies()

  if (!sessionId) {
    sessionId = Array.from(crypto.randomUUID()).join("").slice(0, 32)
    const store = await cookies()
    store.set(CART_COOKIE_NAME, sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 6 * 60 * 60,
    })
  }

  const cart = await updateCartItem(sessionId, item, "add")

  const user = await getCurrentUserFromCookies()
  if (user) {
    syncCartToDb(sessionId, cart.items, user.id).catch(() => {})
  }

  return cart.items
}

export async function removeFromCart(
  productId: string,
  color: string,
  size: string,
): Promise<CartItem[]> {
  const sessionId = await getSessionIdFromCookies()
  if (!sessionId) {
    return []
  }

  const cart = await getRedisCart(sessionId)
  if (!cart) {
    return []
  }

  const item = cart.items.find(
    (i) => i.productId === productId && i.selectedColor === color && i.selectedSize === size,
  )
  if (!item) {
    return []
  }

  const updatedCart = await updateCartItem(sessionId, { ...item, quantity: item.quantity }, "remove")

  const user = await getCurrentUserFromCookies()
  if (user) {
    syncCartToDb(sessionId, updatedCart.items, user.id).catch(() => {})
  }

  return updatedCart.items
}

export async function updateItemQuantity(
  productId: string,
  color: string,
  size: string,
  quantity: number,
): Promise<CartItem[]> {
  const sessionId = await getSessionIdFromCookies()
  if (!sessionId) {
    return []
  }

  const cart = await getRedisCart(sessionId)
  if (!cart) {
    return []
  }

  const item = cart.items.find(
    (i) => i.productId === productId && i.selectedColor === color && i.selectedSize === size,
  )
  if (!item) {
    return []
  }

  const updatedCart = await updateCartItem(
    sessionId,
    { ...item, quantity },
    quantity === 0 ? "remove" : "update",
  )

  const user = await getCurrentUserFromCookies()
  if (user) {
    syncCartToDb(sessionId, updatedCart.items, user.id).catch(() => {})
  }

  return updatedCart.items
}

export async function clearCart(): Promise<void> {
  const sessionId = await getSessionIdFromCookies()
  if (sessionId) {
    await clearRedisCart(sessionId)
  }
}

export async function syncCartToDatabase(): Promise<void> {
  const sessionId = await getSessionIdFromCookies()
  if (!sessionId) return

  const redisCart = await getRedisCart(sessionId)
  if (!redisCart || redisCart.items.length === 0) return

  const user = await getCurrentUserFromCookies()
  const userId = user?.id

  if (userId && redisCart.userId !== userId) {
    await mergeUserCart(userId, sessionId, redisCart.items)
  } else {
    await syncCartToDb(sessionId, redisCart.items, userId)
  }
}

export async function linkCartToUser(): Promise<void> {
  const sessionId = await getSessionIdFromCookies()
  if (!sessionId) return

  const user = await getCurrentUserFromCookies()
  if (!user) return

  const redisCart = await getRedisCart(sessionId)
  if (!redisCart) return

  const dbCart = await getCartByUser(user.id)
  await mergeUserCart(user.id, sessionId, redisCart.items)
  await convertCartToAbandoned(user.id)
  await clearRedisCart(sessionId)
}

export async function getCartTotal(): Promise<number> {
  const { items } = await getCart()
  return items.reduce((total, item) => total + item.price * item.quantity, 0)
}

export async function runCartCleanup(): Promise<number> {
  return cleanupExpiredCarts()
}