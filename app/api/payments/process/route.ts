import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"

const processPaymentSchema = z.object({
  orderId: z.string().uuid(),
  paymentMethod: z.enum(["card", "pse"]),
})

function generateExternalId() {
  return `TXN_${Date.now()}_${Math.random().toString(36).slice(2, 10).toUpperCase()}`
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  }

  const raw = await request.json().catch(() => null)
  const parsed = processPaymentSchema.safeParse(raw)

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload inválido", issues: parsed.error.flatten() },
      { status: 400 },
    )
  }

  const { orderId, paymentMethod } = parsed.data

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { items: true },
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

  const transactionId = generateExternalId()

  try {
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
        await tx.inventory.update({
          where: { productId: item.productId },
          data: {
            reserved: { decrement: item.quantity },
            quantity: { decrement: item.quantity },
          },
        })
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
      paymentMethod,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Payment processing error:", error)
    return NextResponse.json({ error: "Error procesando el pago" }, { status: 500 })
  }
}
