import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { log } from "@/lib/logger"
import { enqueueOrderProcessing } from "@/lib/queue"
import { sendOrderConfirmation } from "@/lib/email"
import { publishUserEvent } from "@/lib/events/bus"
import { notifyAdminPanel } from "@/lib/webhooks/admin-panel"
import { verifyEventSignature, mapWompiStatusToPayment, type WompiTransaction } from "@/lib/wompi"

// Idempotency cache for events (Wompi may retry)
const processedEvents = new Map<string, number>()
const PROCESSED_TTL_MS = 10 * 60 * 1000

function isEventProcessed(key: string): boolean {
  const exp = processedEvents.get(key)
  if (!exp) return false
  if (exp < Date.now()) {
    processedEvents.delete(key)
    return false
  }
  return true
}
function markEventProcessed(key: string) {
  processedEvents.set(key, Date.now() + PROCESSED_TTL_MS)
}

async function createAdminNotification(title: string, message: string, type: "ORDER" | "USER" | "INVENTORY" | "SYSTEM", link?: string) {
  try {
    const notif = await prisma.notification.create({ data: { title, message, type, link } })
    void notifyAdminPanel({ type: "notification.created", data: notif }).catch(() => {})
  } catch (err) {
    log.warn("Failed to create admin notification", { error: (err as Error).message })
  }
}

async function handleApproved(tx: WompiTransaction) {
  const orderId = tx.reference
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true, variant: { include: { inventory: true } } } },
      payment: true,
      user: { select: { id: true, email: true, name: true } },
      shippingAddress: true,
    },
  })
  if (!order) {
    log.error("Wompi webhook: order not found", { orderId, transactionId: tx.id })
    return
  }
  if (order.payment?.status === "SUCCEEDED") {
    log.info("Wompi webhook: order already paid", { orderId })
    return
  }

  await prisma.$transaction(async (db) => {
    await db.payment.update({
      where: { orderId },
      data: { status: "SUCCEEDED", externalId: tx.id, provider: "WOMPI" },
    })
    await db.order.update({ where: { id: orderId }, data: { status: "PAID", paidAt: new Date() } })

    for (const item of order.items) {
      if (item.variant?.inventory) {
        const toDecrement = Math.min(item.quantity, item.variant.inventory.reserved)
        if (toDecrement > 0) {
          await db.inventory.update({
            where: { variantId: item.variant.id },
            data: { reserved: { decrement: toDecrement }, quantity: { decrement: toDecrement } },
          })
        }
      }
    }

    await db.cart.updateMany({
      where: { userId: order.userId, status: "ACTIVE" },
      data: { status: "CONVERTED" },
    })
    await db.auditLog.create({ data: { userId: order.userId, action: "ORDER_PAID" } })
  })

  for (const item of order.items) {
    if (item.variant) {
      void notifyAdminPanel({
        type: "inventory.updated",
        data: {
          variantId: item.variant.id,
          productId: item.productId,
          quantity: item.variant.inventory ? item.variant.inventory.quantity - item.quantity : 0,
          reserved: item.variant.inventory ? Math.max(0, item.variant.inventory.reserved - item.quantity) : 0,
        },
      }).catch(() => {})
    }
  }

  void enqueueOrderProcessing({
    orderId: order.id,
    userId: order.userId,
    email: order.user.email!,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    totalAmount: Number(order.total),
    items: order.items.map((it) => ({
      productName: it.product.name,
      quantity: it.quantity,
      price: Number(it.unitPrice),
    })),
  }).catch((err) => log.error("Failed to enqueue order processing", { orderId, error: err.message }))

  void sendOrderConfirmation({
    orderId: order.id,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    customerName: order.user.name || undefined,
    customerEmail: order.user.email!,
    items: order.items.map((it) => ({
      productName: it.product.name,
      quantity: it.quantity,
      price: Number(it.unitPrice),
    })),
    subtotal: order.items.reduce((s, it) => s + Number(it.unitPrice) * it.quantity, 0),
    shipping:
      Number(order.total) -
      order.items.reduce((s, it) => s + Number(it.unitPrice) * it.quantity, 0),
    total: Number(order.total),
    shippingAddress: order.shippingAddress
      ? {
          line1: order.shippingAddress.line1,
          line2: order.shippingAddress.line2,
          city: order.shippingAddress.city,
          state: order.shippingAddress.state,
          postalCode: order.shippingAddress.postalCode,
        }
      : null,
  }).catch((err) => log.error("Failed to send confirmation email", { orderId, error: err.message }))

  // SSE: avisa al cliente conectado
  void publishUserEvent(order.userId, {
    type: "order.updated",
    orderId,
    status: "PAID",
    paymentStatus: "SUCCEEDED",
    paidAt: new Date().toISOString(),
  }).catch(() => {})

  void notifyAdminPanel({
    type: "order.updated",
    data: { orderId, status: "PAID", paymentStatus: "SUCCEEDED", paidAt: new Date().toISOString(), provider: "WOMPI" },
  }).catch(() => {})

  await createAdminNotification(
    "Pago exitoso",
    `Pedido #${orderId.slice(0, 8).toUpperCase()} por $${Number(order.total).toLocaleString("es-CO")} COP de ${order.user.name || order.user.email} (${tx.payment_method_type})`,
    "ORDER",
    `/orders`,
  )

  log.info("Wompi: order paid", { orderId, transactionId: tx.id, method: tx.payment_method_type })
}

async function handleFailed(tx: WompiTransaction) {
  const orderId = tx.reference
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { variant: { include: { inventory: true } } } },
      payment: true,
    },
  })
  if (!order || order.payment?.status === "SUCCEEDED" || order.payment?.status === "FAILED") return

  await prisma.$transaction(async (db) => {
    await db.payment.update({
      where: { orderId },
      data: { status: "FAILED", externalId: tx.id, provider: "WOMPI" },
    })

    if (order.status === "PENDING") {
      await db.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      })

      for (const item of order.items) {
        if (item.variant?.inventory) {
          const toRelease = Math.min(item.quantity, item.variant.inventory.reserved)
          if (toRelease > 0) {
            await db.inventory.update({
              where: { variantId: item.variant.id },
              data: { reserved: { decrement: toRelease } },
            })
          }
        }
      }
    }

    await db.auditLog.create({ data: { userId: order.userId, action: "PAYMENT_FAILED" } })
  })

  void publishUserEvent(order.userId, {
    type: "order.updated",
    orderId,
    status: "CANCELLED",
    paymentStatus: "FAILED",
    error: tx.status_message ?? null,
  }).catch(() => {})

  void notifyAdminPanel({
    type: "order.updated",
    data: { orderId, status: "CANCELLED", paymentStatus: "FAILED", error: tx.status_message, provider: "WOMPI" },
  }).catch(() => {})

  await createAdminNotification(
    "Pago fallido",
    `Pedido #${orderId.slice(0, 8).toUpperCase()}: ${tx.status_message ?? tx.status}`,
    "ORDER",
    `/orders`,
  )

  log.warn("Wompi: payment failed", { orderId, transactionId: tx.id, status: tx.status })
}

export async function POST(request: NextRequest) {
  let payload: any
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  if (!verifyEventSignature(payload)) {
    log.error("Wompi webhook: invalid signature")
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  const eventType = payload.event as string
  const tx = payload?.data?.transaction as WompiTransaction | undefined
  if (!tx) return NextResponse.json({ error: "No transaction" }, { status: 400 })

  // Idempotencia por (transactionId + status) — Wompi puede reintentar
  const key = `${tx.id}:${tx.status}`
  if (isEventProcessed(key)) {
    return NextResponse.json({ received: true, deduped: true })
  }

  try {
    if (eventType !== "transaction.updated") {
      log.debug("Wompi webhook: ignored event type", { eventType })
      return NextResponse.json({ received: true })
    }

    const paymentStatus = mapWompiStatusToPayment(tx.status)
    if (paymentStatus === "SUCCEEDED") await handleApproved(tx)
    else if (paymentStatus === "FAILED") await handleFailed(tx)
    else log.debug("Wompi webhook: pending state, no-op", { transactionId: tx.id, status: tx.status })

    markEventProcessed(key)
    return NextResponse.json({ received: true })
  } catch (err) {
    log.error("Wompi webhook handler error", { error: (err as Error).message })
    return NextResponse.json({ error: "Handler error" }, { status: 500 })
  }
}
