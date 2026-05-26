import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { buildCheckoutUrl } from "@/lib/wompi"

/**
 * Reintentar pago de una orden PENDING ya creada.
 * Devuelve la URL del Web Checkout de Wompi.
 */
const processPaymentSchema = z.object({
  orderId: z.string().uuid(),
})

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const raw = await request.json().catch(() => null)
  const parsed = processPaymentSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido", issues: parsed.error.flatten() }, { status: 400 })
  }

  const { orderId } = parsed.data
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: {
      shippingAddress: true,
      payment: true,
    },
  })

  if (!order) return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 })

  if (order.status === "PAID") {
    return NextResponse.json({
      success: true,
      alreadyProcessed: true,
      orderId,
      transactionId: order.payment?.externalId,
      status: "approved",
    })
  }

  if (order.status !== "PENDING") {
    return NextResponse.json({ error: `No se puede pagar una orden en estado ${order.status}` }, { status: 409 })
  }

  try {
    const checkoutUrl = buildCheckoutUrl({
      reference: order.id,
      amountInCents: Number(order.total) * 100,
      redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/checkout/confirmation?orderId=${order.id}`,
      customerEmail: user.email!,
      customerFullName: order.shippingAddress?.contactName ?? undefined,
      customerPhoneNumber: order.shippingAddress?.phone ?? undefined,
    })

    return NextResponse.json({
      success: true,
      requiresAction: true,
      checkoutUrl,
      orderId,
      status: "pending",
    })
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Error al iniciar Wompi" },
      { status: 500 },
    )
  }
}
