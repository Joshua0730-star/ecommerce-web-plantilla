import { prisma } from "@/lib/prisma"
import { log } from "@/lib/logger"
import { sendAbandonedCartEmail } from "@/lib/email"
import type { AbandonedCartEmailData } from "@/lib/email"

export interface AbandonedCartJobResult {
  duration: number
  cartsProcessed: number
  emailsSent: number
  errors: number
  staleOrdersCancelled: number
  expiredSessionsDeleted: number
}

const ABANDONED_CART_HOURS = parseInt(process.env.ABANDONED_CART_HOURS || "24", 10)
const STALE_ORDER_MINUTES = 30

async function getAbandonedCarts() {
  const thresholdDate = new Date(Date.now() - ABANDONED_CART_HOURS * 60 * 60 * 1000)
  const carts = await prisma.cart.findMany({
    where: {
      status: "ACTIVE",
      updatedAt: { lt: thresholdDate },
      user: {
        emailVerified: { not: null },
        email: { not: undefined },
      },
    },
    include: {
      user: { select: { id: true, email: true, name: true } },
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              images: { take: 1, orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  })
  return carts.filter((cart) => cart.items.length > 0)
}

async function markCartAsAbandoned(cartId: string, userId: string) {
  await prisma.cart.update({
    where: { id: cartId },
    data: { status: "ABANDONED" },
  })
  await prisma.auditLog
    .create({ data: { userId, action: "ORDER_CANCELLED" } })
    .catch(() => { })
}

async function cleanupExpiredSessions() {
  const result = await prisma.session.deleteMany({
    where: { expires: { lt: new Date() } },
  })
  return result.count
}

async function cleanupStalePendingOrders(): Promise<number> {
  const threshold = new Date(Date.now() - STALE_ORDER_MINUTES * 60 * 1000)
  const staleOrders = await prisma.order.findMany({
    where: { status: "PENDING", placedAt: { lt: threshold } },
    select: { id: true },
  })
  if (staleOrders.length === 0) return 0
  const staleIds = staleOrders.map((o) => o.id)

  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { orderId: { in: staleIds }, status: "PENDING" },
      data: { status: "FAILED" },
    })
    await tx.order.updateMany({
      where: { id: { in: staleIds } },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    })
    for (const orderId of staleIds) {
      const items = await tx.orderItem.findMany({
        where: { orderId },
        include: { product: { include: { variants: { include: { inventory: true } } } } },
      })
      for (const item of items) {
        for (const variant of item.product.variants) {
          if (variant.inventory && variant.inventory.reserved >= item.quantity) {
            await tx.inventory.update({
              where: { variantId: variant.id },
              data: { reserved: { decrement: item.quantity } },
            })
          }
        }
      }
    }
  })
  return staleIds.length
}

export async function runAbandonedCartJob(): Promise<AbandonedCartJobResult> {
  const startTime = Date.now()
  log.info("Abandoned cart job started", { thresholdHours: ABANDONED_CART_HOURS })

  const expiredSessionsDeleted = await cleanupExpiredSessions()
  const staleOrdersCancelled = await cleanupStalePendingOrders()
  const carts = await getAbandonedCarts()

  let emailsSent = 0
  let errors = 0

  for (const cart of carts) {
    if (!cart.user?.email) continue
    try {
      const emailData: AbandonedCartEmailData = {
        cartId: cart.id,
        customerName: cart.user.name || undefined,
        items: cart.items.map((it) => ({
          productName: it.product.name,
          quantity: it.quantity,
          price: Number(it.product.price),
          image: it.product.images[0]?.url ?? undefined,
        })),
        totalValue: cart.items.reduce((sum, it) => sum + Number(it.product.price) * it.quantity, 0),
      }
      const ok = await sendAbandonedCartEmail(cart.user.email, emailData)
      if (ok) {
        await markCartAsAbandoned(cart.id, cart.user.id)
        emailsSent++
      } else {
        errors++
      }
      // Pequeño throttle para no saturar Resend
      await new Promise((r) => setTimeout(r, 250))
    } catch (err) {
      log.error("Abandoned cart email failed", { cartId: cart.id, error: (err as Error).message })
      errors++
    }
  }

  const duration = Date.now() - startTime
  log.info("Abandoned cart job completed", {
    duration,
    cartsProcessed: carts.length,
    emailsSent,
    errors,
    staleOrdersCancelled,
    expiredSessionsDeleted,
  })

  return {
    duration,
    cartsProcessed: carts.length,
    emailsSent,
    errors,
    staleOrdersCancelled,
    expiredSessionsDeleted,
  }
}
