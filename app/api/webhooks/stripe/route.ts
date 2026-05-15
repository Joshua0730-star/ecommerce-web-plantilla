import { type NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"
import { prisma } from "@/lib/prisma"
import { log } from "@/lib/logger"
import { enqueueOrderProcessing } from "@/lib/queue"
import { sendOrderConfirmation } from "@/lib/email"
import { publishUserEvent } from "@/lib/events/bus"
import { notifyAdminPanel } from "@/lib/webhooks/admin-panel"

const stripeWebhook = new Stripe(process.env.STRIPE_SECRET_KEY!)

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

const processedEvents = new Map<string, number>()
const PROCESSED_TTL_MS = 5 * 60 * 1000

function isEventProcessed(eventId: string): boolean {
  const expiresAt = processedEvents.get(eventId)
  if (!expiresAt) return false
  if (expiresAt < Date.now()) {
    processedEvents.delete(eventId)
    return false
  }
  return true
}

function markEventProcessed(eventId: string): void {
  processedEvents.set(eventId, Date.now() + PROCESSED_TTL_MS)
}

async function notifyOrderUpdated(
  orderId: string,
  data: Record<string, unknown>
): Promise<void> {
  try {
    await notifyAdminPanel({
      type: "order.updated",
      data: { orderId, ...data },
    })
  } catch (err) {
    log.warn("Failed to notify admin panel of order update", { orderId, error: (err as Error).message })
  }
}

async function createAdminNotification(
  title: string,
  message: string,
  type: "ORDER" | "USER" | "INVENTORY" | "SYSTEM",
  link?: string
) {
  let notification: { id: string; title: string; message: string; type: string; link: string | null; read: boolean; createdAt: Date } | null = null
  try {
    notification = await prisma.notification.create({
      data: { title, message, type, link },
    })
  } catch (err) {
    log.error("Failed to create notification", { error: (err as Error).message })
  }

  try {
    await notifyAdminPanel({
      type: "notification.created",
      data: notification ?? { title, message, type, link },
    })
  } catch (err) {
    log.warn("Failed to push notification to admin panel", { title, error: (err as Error).message })
  }
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId
  if (!orderId) {
    log.error("Stripe webhook: no orderId in session metadata", { sessionId: session.id })
    return
  }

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
    log.error("Stripe webhook: order not found", { orderId })
    return
  }

  if (order.payment?.status === "SUCCEEDED") {
    log.info("Stripe webhook: order already paid", { orderId })
    return
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId },
      data: {
        status: "SUCCEEDED",
        externalId: session.id,
      },
    })

    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        paidAt: new Date(),
      },
    })

    for (const item of order.items) {
      if (item.variant?.inventory) {
        const toDecrement = Math.min(
          item.quantity,
          item.variant.inventory.reserved
        )
        if (toDecrement > 0) {
          await tx.inventory.update({
            where: { variantId: item.variant.id },
            data: {
              reserved: { decrement: toDecrement },
              quantity: { decrement: toDecrement },
            },
          })
        }
      }
    }

    await tx.cart.updateMany({
      where: { userId: order.userId, status: "ACTIVE" },
      data: { status: "CONVERTED" },
    })

    await tx.auditLog.create({
      data: {
        userId: order.userId,
        action: "ORDER_PAID",
      },
    })
  })

  for (const item of order.items) {
    if (item.variant) {
      notifyAdminPanel({
        type: "inventory.updated",
        data: {
          variantId: item.variant.id,
          productId: item.productId,
          quantity: item.variant.inventory ? item.variant.inventory.quantity - item.quantity : 0,
          reserved: item.variant.inventory ? Math.max(0, item.variant.inventory.reserved - item.quantity) : 0,
        },
      }).catch(() => { })
    }
  }

  enqueueOrderProcessing({
    orderId: order.id,
    userId: order.userId,
    email: order.user.email!,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    totalAmount: Number(order.total),
    items: order.items.map((item) => ({
      productName: item.product.name,
      quantity: item.quantity,
      price: Number(item.unitPrice),
    })),
  }).catch((err) => {
    log.error("Failed to enqueue order processing", {
      orderId,
      error: err.message,
    })
  })

  await sendOrderConfirmation({
    orderId: order.id,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    customerName: order.user.name || undefined,
    customerEmail: order.user.email!,
    items: order.items.map((item) => ({
      productName: item.product.name,
      quantity: item.quantity,
      price: Number(item.unitPrice),
    })),
    subtotal: order.items.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0),
    shipping: Number(order.total) - order.items.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0),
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
  }).catch((err) => {
    log.error("Failed to send confirmation email", {
      orderId,
      error: err.message,
    })
  })

  log.info("Order payment confirmed via webhook", {
    orderId,
    stripeSessionId: session.id,
    amount: session.amount_total,
  })

  publishUserEvent(order.userId, {
    type: "order.updated",
    orderId,
    status: "PAID",
    paymentStatus: "SUCCEEDED",
    paidAt: new Date().toISOString(),
  }).catch(() => { })

  await notifyOrderUpdated(orderId, {
    status: "PAID",
    paymentStatus: "SUCCEEDED",
    paidAt: new Date().toISOString(),
  })

  await createAdminNotification(
    "Pago exitoso",
    `Pedido #${orderId.slice(0, 8).toUpperCase()} por $${Number(order.total).toLocaleString("es-CO")} COP de ${order.user.name || order.user.email}`,
    "ORDER",
    `/orders`
  )
}

async function handleCheckoutSessionExpired(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId
  if (!orderId) return

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { variant: { include: { inventory: true } } } },
      payment: true,
    },
  })

  if (!order || order.status !== "PENDING") return

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId },
      data: { status: "FAILED" },
    })

    await tx.order.update({
      where: { id: orderId },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    })

    for (const item of order.items) {
      if (item.variant?.inventory) {
        const toRelease = Math.min(item.quantity, item.variant.inventory.reserved)
        if (toRelease > 0) {
          await tx.inventory.update({
            where: { variantId: item.variant.id },
            data: { reserved: { decrement: toRelease } },
          })
        }
      }
    }

    await tx.auditLog.create({
      data: {
        userId: order.userId,
        action: "ORDER_CANCELLED",
      },
    })
  })

  for (const item of order.items) {
    if (item.variant) {
      notifyAdminPanel({
        type: "inventory.updated",
        data: {
          variantId: item.variant.id,
          productId: item.productId,
          quantity: item.variant.inventory?.quantity ?? 0,
          reserved: item.variant.inventory ? Math.max(0, item.variant.inventory.reserved - item.quantity) : 0,
        },
      }).catch(() => { })
    }
  }

  log.info("Order cancelled due to expired checkout session", { orderId })

  publishUserEvent(order.userId, {
    type: "order.updated",
    orderId,
    status: "CANCELLED",
    paymentStatus: "FAILED",
    cancelledAt: new Date().toISOString(),
  }).catch(() => { })

  await notifyOrderUpdated(orderId, {
    status: "CANCELLED",
    paymentStatus: "FAILED",
    cancelledAt: new Date().toISOString(),
  })

  await createAdminNotification(
    "Pedido cancelado",
    `Pedido #${orderId.slice(0, 8).toUpperCase()} cancelado por expiración de sesión de pago`,
    "ORDER",
    `/orders`
  )
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  const session = await stripeWebhook.checkout.sessions.list({
    payment_intent: paymentIntent.id,
    limit: 1,
  })

  const checkoutSession = session.data[0]
  if (!checkoutSession?.metadata?.orderId) return

  const orderId = checkoutSession.metadata.orderId

  const existing = await prisma.payment.findUnique({
    where: { orderId },
    select: { status: true, order: { select: { userId: true, status: true } } },
  })

  if (existing?.status === "FAILED" || existing?.status === "SUCCEEDED") {
    log.info("Stripe webhook: payment already in terminal state", {
      orderId,
      currentStatus: existing.status,
    })
    return
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { orderId },
      data: { status: "FAILED" },
    })

    if (existing?.order?.status === "PENDING") {
      await tx.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      })

      const orderItems = await tx.orderItem.findMany({
        where: { orderId },
        include: { variant: { include: { inventory: true } } },
      })

      for (const item of orderItems) {
        if (item.variant?.inventory) {
          const toRelease = Math.min(item.quantity, item.variant.inventory.reserved)
          if (toRelease > 0) {
            await tx.inventory.update({
              where: { variantId: item.variant.id },
              data: { reserved: { decrement: toRelease } },
            })
          }
        }
      }
    }

    await tx.auditLog.create({
      data: {
        userId: existing?.order?.userId,
        action: "PAYMENT_FAILED",
      },
    })
  })

  if (existing?.order?.status === "PENDING") {
    const updatedItems = await prisma.orderItem.findMany({
      where: { orderId },
      include: { variant: { include: { inventory: true } } },
    })

    for (const item of updatedItems) {
      if (item.variant) {
        notifyAdminPanel({
          type: "inventory.updated",
          data: {
            variantId: item.variant.id,
            productId: item.productId,
            quantity: item.variant.inventory?.quantity ?? 0,
            reserved: item.variant.inventory?.reserved ?? 0,
          },
        }).catch(() => { })
      }
    }
  }

  log.warn("Payment failed via webhook", {
    orderId,
    paymentIntentId: paymentIntent.id,
    lastError: paymentIntent.last_payment_error?.message,
  })

  await notifyOrderUpdated(orderId, {
    paymentStatus: "FAILED",
    error: paymentIntent.last_payment_error?.message,
  })

  if (existing?.order) {
    publishUserEvent(existing.order.userId, {
      type: "order.updated",
      orderId,
      status: existing.order.status === "PENDING" ? "CANCELLED" : existing.order.status,
      paymentStatus: "FAILED",
      error: paymentIntent.last_payment_error?.message ?? null,
    }).catch(() => { })
  }

  await createAdminNotification(
    "Pago fallido",
    `El pago del pedido #${orderId.slice(0, 8).toUpperCase()} fue rechazado: ${paymentIntent.last_payment_error?.message || "Error desconocido"}`,
    "ORDER",
    `/orders`
  )
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  log.info("Payment intent succeeded", {
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
  })
}

async function handleInvoiceCreated(invoice: Stripe.Invoice) {
  log.info("Stripe invoice created", {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    amount: invoice.amount_due,
    status: invoice.status,
  })
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  await createAdminNotification(
    "Factura pagada",
    `Factura ${invoice.number || invoice.id} pagada por $${(invoice.amount_paid / 100).toFixed(2)}`,
    "ORDER",
    `/orders`
  )

  log.info("Stripe invoice paid", {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    amount: invoice.amount_paid,
  })
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  await createAdminNotification(
    "Pago de factura fallido",
    `El pago de la factura ${invoice.number || invoice.id} falló (intentos: ${invoice.attempt_count})`,
    "ORDER",
    `/orders`
  )

  log.warn("Stripe invoice payment failed", {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    attemptCount: invoice.attempt_count,
  })
}

async function handleCustomerUpdated(customer: Stripe.Customer) {
  log.info("Stripe customer updated", {
    customerId: customer.id,
    email: customer.email,
  })
}

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get("stripe-signature")

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripeWebhook.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    log.error("Stripe webhook signature verification failed", {
      error: (err as Error).message,
    })
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  if (isEventProcessed(event.id)) {
    log.info("Stripe webhook: event already processed (idempotency cache)", {
      eventId: event.id,
      type: event.type,
    })
    return NextResponse.json({ received: true, deduped: true })
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(
          event.data.object as Stripe.Checkout.Session
        )
        break

      case "checkout.session.expired":
        await handleCheckoutSessionExpired(
          event.data.object as Stripe.Checkout.Session
        )
        break

      case "payment_intent.payment_failed":
        await handlePaymentIntentFailed(
          event.data.object as Stripe.PaymentIntent
        )
        break

      case "payment_intent.succeeded":
        await handlePaymentIntentSucceeded(
          event.data.object as Stripe.PaymentIntent
        )
        break

      case "customer.created":
      case "customer.updated":
        await handleCustomerUpdated(
          event.data.object as Stripe.Customer
        )
        break

      case "invoice.created":
        await handleInvoiceCreated(
          event.data.object as Stripe.Invoice
        )
        break

      case "invoice.paid":
        await handleInvoicePaid(
          event.data.object as Stripe.Invoice
        )
        break

      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(
          event.data.object as Stripe.Invoice
        )
        break

      case "invoice.deleted":
        log.info("Stripe invoice deleted", {
          invoiceId: (event.data.object as Stripe.Invoice).id,
        })
        break

      default:
        log.debug("Unhandled Stripe webhook event", { type: event.type })
    }

    markEventProcessed(event.id)
  } catch (err) {
    log.error("Stripe webhook handler error", {
      type: event.type,
      error: (err as Error).message,
    })
    return NextResponse.json({ error: "Handler error" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
