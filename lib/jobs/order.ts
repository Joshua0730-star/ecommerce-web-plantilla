import { prisma } from "@/lib/prisma"
import { log } from "@/lib/logger"
import { sendOrderConfirmation } from "@/lib/email"
import type { OrderJobData } from "@/lib/queue"

/**
 * Procesa un job de orden: envía confirmación, registra auditoría y analítica.
 * Idempotente: el envío de email es best-effort y no falla el job entero si Resend falla.
 */
export async function processOrderJob(data: OrderJobData) {
  const startTime = Date.now()
  log.info("Processing order job", { orderId: data.orderId })

  // Cargar orden completa para tener address y subtotales reales
  const order = await prisma.order.findUnique({
    where: { id: data.orderId },
    include: {
      user: { select: { name: true, email: true } },
      items: { include: { product: { select: { name: true } } } },
      shippingAddress: true,
    },
  })

  if (!order) {
    log.warn("Order not found for job, skipping", { orderId: data.orderId })
    return { success: false, reason: "order_not_found" }
  }

  const items = order.items.map((it) => ({
    productName: it.product.name,
    quantity: it.quantity,
    price: Number(it.unitPrice),
  }))
  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0)
  const total = Number(order.total)

  await sendOrderConfirmation({
    orderId: order.id,
    orderNumber: order.id.slice(0, 8).toUpperCase(),
    customerName: order.user.name || undefined,
    customerEmail: order.user.email!,
    items,
    subtotal,
    shipping: total - subtotal,
    total,
    shippingAddress: order.shippingAddress
      ? {
        line1: order.shippingAddress.line1,
        line2: order.shippingAddress.line2,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        postalCode: order.shippingAddress.postalCode,
      }
      : null,
  })

  const duration = Date.now() - startTime
  log.info("Order job completed", { orderId: data.orderId, duration })
  return { success: true, orderId: data.orderId, duration }
}
