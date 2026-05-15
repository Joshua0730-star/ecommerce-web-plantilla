import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { normalizeToStripe } from "@/lib/utils/price"

const processPaymentSchema = z.object({
  orderId: z.string().uuid(),
  paymentMethod: z.enum(["card", "pse"]),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
})

function getStripeSecret() {
  const secret = process.env.STRIPE_SECRET_KEY
  if (!secret) {
    throw new Error("STRIPE_SECRET_KEY no está configurado")
  }
  return secret
}

async function createStripeCheckoutSession(input: {
  order: any
  user: { email: string; id: string }
  successUrl: string
  cancelUrl: string
}) {
  const body = new URLSearchParams()
  body.set("mode", "payment")
  body.set("customer_email", input.user.email)
  body.set("success_url", input.successUrl)
  body.set("cancel_url", input.cancelUrl)
  body.set("metadata[orderId]", input.order.id)
  body.set("metadata[userId]", input.user.id)

  input.order.items.forEach((item: any, index: number) => {
    body.set(`line_items[${index}][quantity]`, String(item.quantity))
    body.set(`line_items[${index}][price_data][currency]`, input.order.currency.toLowerCase())
    body.set(`line_items[${index}][price_data][unit_amount]`, String(normalizeToStripe(Number(item.unitPrice))))
    body.set(`line_items[${index}][price_data][product_data][name]`, item.product.name)
  })

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getStripeSecret()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  })

  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(payload?.error?.message || "No se pudo crear la sesión de Stripe")
  }

  return payload as { id: string; url?: string | null }
}

function generateExternalId() {
  return `TXN_${Date.now()}_${Math.random().toString(36).slice(2, 10).toUpperCase()}`
}

async function processManualPsePayment(order: any) {
  const transactionId = generateExternalId()

  const result = await prisma.$transaction(async (tx: any) => {
    const payment = await tx.payment.upsert({
      where: { orderId: order.id },
      update: {
        provider: "MANUAL",
        amount: order.total,
        currency: order.currency,
        status: "SUCCEEDED",
        externalId: transactionId,
      },
      create: {
        orderId: order.id,
        provider: "MANUAL",
        amount: order.total,
        currency: order.currency,
        status: "SUCCEEDED",
        externalId: transactionId,
      },
    })

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
      },
    })

    for (const item of order.items) {
      if (item.variant?.inventory) {
        const toDecrement = Math.min(item.quantity, item.variant.inventory.reserved)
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

    return payment
  })

  return NextResponse.json({
    success: true,
    transactionId,
    paymentId: result.id,
    orderId: order.id,
    amount: Number(order.total),
    currency: order.currency,
    status: "approved",
    paymentMethod: "pse",
    timestamp: new Date().toISOString(),
  })
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  }

  const raw = await request.json().catch(() => null)
  const parsed = processPaymentSchema.safeParse(raw)

  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido", issues: parsed.error.flatten() }, { status: 400 })
  }

  const { orderId, paymentMethod, successUrl, cancelUrl } = parsed.data

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { items: { include: { product: true, variant: { include: { inventory: true } } } } },
  })

  if (!order) {
    return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 })
  }

  if (order.status === "PAID") {
    const existing = await prisma.payment.findUnique({ where: { orderId } })
    return NextResponse.json({
      success: true,
      orderId: order.id,
      paymentId: existing?.id,
      transactionId: existing?.externalId,
      status: "approved",
      alreadyProcessed: true,
    })
  }

  if (order.status !== "PENDING") {
    return NextResponse.json({ error: `No se puede pagar una orden en estado ${order.status}` }, { status: 409 })
  }

  if (paymentMethod === "card") {
    if (!successUrl || !cancelUrl) {
      return NextResponse.json({ error: "Faltan URLs de retorno para Stripe" }, { status: 400 })
    }

    try {
      const session = await createStripeCheckoutSession({
        order,
        user: { id: user.id, email: user.email },
        successUrl,
        cancelUrl,
      })

      await prisma.payment.upsert({
        where: { orderId: order.id },
        update: {
          provider: "STRIPE",
          amount: order.total,
          currency: order.currency,
          status: "PENDING",
          externalId: session.id,
        },
        create: {
          orderId: order.id,
          provider: "STRIPE",
          amount: order.total,
          currency: order.currency,
          status: "PENDING",
          externalId: session.id,
        },
      })

      return NextResponse.json({
        success: true,
        requiresAction: true,
        checkoutUrl: session.url,
        sessionId: session.id,
        orderId: order.id,
        status: "pending",
      })
    } catch (error: any) {
      return NextResponse.json({ error: error?.message || "No se pudo iniciar Stripe Checkout" }, { status: 500 })
    }
  }

  try {
    return await processManualPsePayment(order)
  } catch (error) {
    console.error("Payment processing error:", error)
    return NextResponse.json({ error: "Error procesando el pago" }, { status: 500 })
  }
}
