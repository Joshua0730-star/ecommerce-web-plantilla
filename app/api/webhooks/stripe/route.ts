import { type NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"
import { prisma } from "@/lib/prisma"
import { log } from "@/lib/logger"
import { enqueueOrderProcessing } from "@/lib/queue"
import { sendOrderConfirmation } from "@/lib/email"

const stripeWebhook = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil",
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

const processedEvents = new Set<string>()

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId
  if (!orderId) {
    log.error("Stripe webhook: no orderId in session metadata", { sessionId: session.id })
    return
  }

  if (processedEvents.has(session.id)) {
    log.info("Stripe webhook: event already processed", { sessionId: session.id })
    return
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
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
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        include: {
          variants: {
            include: { inventory: true },
          },
        },
      })

      if (product) {
        for (const variant of product.variants) {
          if (variant.inventory) {
            const toDecrement = Math.min(
              item.quantity,
              variant.inventory.reserved
            )
            if (toDecrement > 0) {
              await tx.inventory.update({
                where: { variantId: variant.id },
                data: {
                  reserved: { decrement: toDecrement },
                  quantity: { decrement: toDecrement },
                },
              })
            }
          }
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

  processedEvents.add(session.id)
  setTimeout(() => processedEvents.delete(session.id), 5 * 60 * 1000)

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

  await sendOrderConfirmation(order.user.email!, {
    orderId: order.id,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    totalAmount: Number(order.total),
    items: order.items.map((item) => ({
      productName: item.product.name,
      quantity: item.quantity,
      price: Number(item.unitPrice),
    })),
    customerName: order.user.name,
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
}

async function handleCheckoutSessionExpired(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId
  if (!orderId) return

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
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
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        include: { variants: { include: { inventory: true } } },
      })

      if (product) {
        for (const variant of product.variants) {
          if (variant.inventory && variant.inventory.reserved >= item.quantity) {
            await tx.inventory.update({
              where: { variantId: variant.id },
              data: { reserved: { decrement: item.quantity } },
            })
          }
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

  log.info("Order cancelled due to expired checkout session", { orderId })
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  const session = await stripeWebhook.checkout.sessions.list({
    payment_intent: paymentIntent.id,
    limit: 1,
  })

  const checkoutSession = session.data[0]
  if (!checkoutSession?.metadata?.orderId) return

  const orderId = checkoutSession.metadata.orderId

  await prisma.payment.update({
    where: { orderId },
    data: { status: "FAILED" },
  })

  log.warn("Payment failed via webhook", {
    orderId,
    paymentIntentId: paymentIntent.id,
    lastError: paymentIntent.last_payment_error?.message,
  })
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  log.info("Payment intent succeeded", {
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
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

      default:
        log.info("Unhandled Stripe webhook event", { type: event.type })
    }
  } catch (err) {
    log.error("Stripe webhook handler error", {
      type: event.type,
      error: (err as Error).message,
    })
    return NextResponse.json({ error: "Handler error" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
