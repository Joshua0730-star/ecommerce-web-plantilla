import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"

const confirmSchema = z.object({
  orderId: z.string().uuid(),
  sessionId: z.string().min(1),
})

function getStripeSecret() {
  const secret = process.env.STRIPE_SECRET_KEY
  if (!secret) {
    throw new Error("STRIPE_SECRET_KEY no está configurado")
  }
  return secret
}

async function getStripeCheckoutSession(sessionId: string) {
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
    headers: {
      Authorization: `Bearer ${getStripeSecret()}`,
    },
  })

  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(payload?.error?.message || "No se pudo consultar la sesión de Stripe")
  }

  return payload as { id: string; payment_status?: string; metadata?: Record<string, string> }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  }

  const raw = await request.json().catch(() => null)
  const parsed = confirmSchema.safeParse(raw)

  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido", issues: parsed.error.flatten() }, { status: 400 })
  }

  const { orderId, sessionId } = parsed.data

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { items: { include: { variant: { include: { inventory: true } } } } },
  })

  if (!order) {
    return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 })
  }

  if (order.status === "PAID") {
    const payment = await prisma.payment.findUnique({ where: { orderId: order.id } })
    return NextResponse.json({
      success: true,
      alreadyProcessed: true,
      orderId: order.id,
      transactionId: payment?.externalId,
    })
  }

  if (order.status !== "PENDING") {
    return NextResponse.json({ error: `La orden está en estado ${order.status}` }, { status: 409 })
  }

  try {
    const session = await getStripeCheckoutSession(sessionId)

    if (session.metadata?.orderId !== order.id) {
      return NextResponse.json({ error: "La sesión no corresponde a esta orden" }, { status: 400 })
    }

    if (session.payment_status !== "paid") {
      return NextResponse.json({ error: "El pago aún no fue confirmado por Stripe" }, { status: 409 })
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.payment.upsert({
        where: { orderId: order.id },
        update: {
          provider: "STRIPE",
          status: "SUCCEEDED",
          externalId: session.id,
          amount: order.total,
          currency: order.currency,
        },
        create: {
          orderId: order.id,
          provider: "STRIPE",
          status: "SUCCEEDED",
          externalId: session.id,
          amount: order.total,
          currency: order.currency,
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
    })

    return NextResponse.json({
      success: true,
      orderId: order.id,
      transactionId: session.id,
      status: "approved",
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "No se pudo confirmar el pago" }, { status: 500 })
  }
}
