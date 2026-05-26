import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { getTransaction, getTransactionByReference, mapWompiStatusToPayment } from "@/lib/wompi"

const confirmSchema = z.object({
  orderId: z.string().uuid(),
  transactionId: z.string().min(1).optional(),
})

/**
 * Endpoint de "polling" que la página de confirmación llama cuando
 * Wompi redirige al usuario, por si el webhook aún no llegó.
 * Si el webhook ya marcó la orden como PAID, devuelve estado actual sin llamar a Wompi.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const raw = await request.json().catch(() => null)
  const parsed = confirmSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido", issues: parsed.error.flatten() }, { status: 400 })
  }

  const { orderId, transactionId } = parsed.data

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { payment: true },
  })
  if (!order) return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 })

  // Ya finalizada por webhook
  if (order.status === "PAID") {
    return NextResponse.json({
      success: true,
      orderId,
      status: "approved",
      transactionId: order.payment?.externalId,
    })
  }

  if (order.status === "CANCELLED") {
    return NextResponse.json({
      success: false,
      orderId,
      status: "declined",
      error: "Pago rechazado o expirado",
    })
  }

  // Polling a Wompi
  try {
    const tx = transactionId
      ? await getTransaction(transactionId)
      : await getTransactionByReference(orderId)

    if (!tx) {
      return NextResponse.json({ success: false, status: "pending", message: "Transacción no encontrada aún" })
    }

    const mapped = mapWompiStatusToPayment(tx.status)

    // No mutamos la DB aquí: el webhook es la source of truth.
    // Solo respondemos el estado actual para que la UI decida.
    return NextResponse.json({
      success: mapped === "SUCCEEDED",
      orderId,
      transactionId: tx.id,
      status:
        mapped === "SUCCEEDED" ? "approved" : mapped === "FAILED" ? "declined" : "pending",
      paymentMethod: tx.payment_method_type,
    })
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "No se pudo confirmar el pago" },
      { status: 500 },
    )
  }
}
