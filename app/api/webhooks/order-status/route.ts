import { type NextRequest, NextResponse } from "next/server"
import { createHmac, timingSafeEqual } from "crypto"
import { prisma } from "@/lib/prisma"
import { sendOrderStatusUpdate } from "@/lib/email"
import { log } from "@/lib/logger"

const WEBHOOK_SECRET = process.env.ADMIN_PANEL_WEBHOOK_SECRET || ""

function verifySignature(rawBody: string, signature: string | undefined): boolean {
  if (!signature || !WEBHOOK_SECRET) return false
  const expected = createHmac("sha256", WEBHOOK_SECRET).update(rawBody).digest("hex")
  const provided = signature.startsWith("sha256=") ? signature.slice(7) : signature
  if (expected.length !== provided.length) return false
  try {
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"))
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  const signature = request.headers.get("x-webhook-signature")

  if (!verifySignature(rawBody, signature ?? undefined)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  const body = JSON.parse(rawBody) as {
    orderId: string
    status: string
  }

  if (!body.orderId || !body.status) {
    return NextResponse.json({ error: "Missing orderId or status" }, { status: 400 })
  }

  const validStatuses = ["SHIPPED", "DELIVERED", "CANCELLED"]
  if (!validStatuses.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 })
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: body.orderId },
      include: {
        items: { include: { product: true } },
        user: { select: { id: true, email: true, name: true } },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    const updateData: Record<string, unknown> = { status: body.status }
    if (body.status === "DELIVERED") updateData.deliveredAt = new Date()
    if (body.status === "CANCELLED") updateData.cancelledAt = new Date()

    await prisma.order.update({
      where: { id: body.orderId },
      data: updateData,
    })

    if (order.user?.email) {
      sendOrderStatusUpdate({
        orderId: order.id,
        orderNumber: order.id.slice(0, 8).toUpperCase(),
        customerName: order.user.name || undefined,
        customerEmail: order.user.email,
        status: body.status,
        total: Number(order.total),
        items: order.items.map((item) => ({
          productName: item.product.name,
          quantity: item.quantity,
        })),
      }).catch((err) => {
        log.error("Failed to send order status email", {
          orderId: body.orderId,
          status: body.status,
          error: err.message,
        })
      })
    }

    log.info("Order status updated via admin webhook", {
      orderId: body.orderId,
      status: body.status,
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    log.error("Order status webhook error", {
      orderId: body.orderId,
      status: body.status,
      error: (error as Error).message,
    })
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
