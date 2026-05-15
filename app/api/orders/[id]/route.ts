import { NextResponse, type NextRequest } from "next/server"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { publishUserEvent } from "@/lib/events/bus"
import { getMainImageUrl } from "@/lib/utils/image"
import { log } from "@/lib/logger"

export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

type SerializableOrder = Record<string, unknown> & {
  id: string
  status: string
  total: unknown
  currency: string
  placedAt: Date
  paidAt: Date | null
  cancelledAt: Date | null
  items: Array<Record<string, unknown>>
  shippingAddress: Record<string, unknown> | null
  payment: Record<string, unknown> | null
}

function serialize(order: SerializableOrder) {
  return {
    id: order.id,
    status: order.status,
    total: Number(order.total),
    currency: order.currency,
    placedAt: order.placedAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    items: (order.items as Array<Record<string, any>>).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product?.name ?? "Producto",
      productSlug: item.product?.slug ?? null,
      productImage:
        getMainImageUrl(item.variant?.images ?? []) ?? getMainImageUrl(item.product?.images ?? []) ?? null,
      variant: item.variant
        ? {
          id: item.variant.id,
          color: item.variant.color ?? null,
          size: item.variant.size ?? null,
        }
        : null,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
    shippingAddress: order.shippingAddress
      ? {
        contactName: order.shippingAddress.contactName,
        phone: order.shippingAddress.phone,
        line1: order.shippingAddress.line1,
        line2: order.shippingAddress.line2,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        postalCode: order.shippingAddress.postalCode,
        countryCode: order.shippingAddress.countryCode,
      }
      : null,
    payment: order.payment
      ? {
        provider: order.payment.provider,
        amount: Number(order.payment.amount),
        status: order.payment.status,
        externalId: order.payment.externalId,
      }
      : null,
  }
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const order = await prisma.order.findFirst({
    where: { id, userId: user.id },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
            },
          },
          variant: {
            select: {
              id: true,
              color: true,
              size: true,
              images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
            },
          },
        },
      },
      shippingAddress: true,
      payment: true,
    },
  })

  if (!order) return NextResponse.json({ error: "No encontrado" }, { status: 404 })
  return NextResponse.json({ order: serialize(order) })
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const action = body?.action as string | undefined

  if (action !== "cancel") {
    return NextResponse.json({ error: "Acción no soportada" }, { status: 400 })
  }

  try {
    const order = await prisma.order.findFirst({
      where: { id, userId: user.id },
      include: { items: true, payment: true },
    })
    if (!order) return NextResponse.json({ error: "No encontrado" }, { status: 404 })

    if (order.status !== "PENDING") {
      return NextResponse.json(
        { error: "Solo puedes cancelar pedidos pendientes" },
        { status: 400 }
      )
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      })
      if (order.payment) {
        await tx.payment.update({
          where: { orderId: id },
          data: { status: "FAILED" },
        })
      }
      // Liberar inventario reservado por cada item con variante
      for (const item of order.items) {
        if (!item.variantId) continue
        const inv = await tx.inventory.findUnique({
          where: { variantId: item.variantId },
          select: { reserved: true },
        })
        if (!inv) continue
        const release = Math.min(inv.reserved, item.quantity)
        if (release > 0) {
          await tx.inventory.update({
            where: { variantId: item.variantId },
            data: { reserved: { decrement: release } },
          })
        }
      }
      await tx.auditLog.create({
        data: { userId: user.id, action: "ORDER_CANCELLED" },
      })
    })

    publishUserEvent(user.id, {
      type: "order.updated",
      orderId: id,
      status: "CANCELLED",
      cancelledAt: new Date().toISOString(),
    }).catch(() => { })

    const refreshed = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
              },
            },
            variant: {
              select: {
                id: true,
                color: true,
                size: true,
                images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] },
              },
            },
          },
        },
        shippingAddress: true,
        payment: true,
      },
    })

    return NextResponse.json({ order: refreshed ? serialize(refreshed) : null })
  } catch (err) {
    log.error("Failed to cancel order", { error: (err as Error).message, userId: user.id, id })
    return NextResponse.json({ error: "Error al cancelar" }, { status: 500 })
  }
}
