import { NextResponse } from "next/server"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getMainImageUrl } from "@/lib/utils/image"

export async function GET(request: Request) {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const limit = parseInt(searchParams.get("limit") || "10")
  const offset = parseInt(searchParams.get("offset") || "0")
  const status = searchParams.get("status")

  const where: any = { userId: user.id }
  if (status) {
    where.status = status
  }

  try {
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { placedAt: "desc" },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, name: true, images: { take: 1, orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }] } },
              },
            },
          },
          shippingAddress: true,
          payment: true,
        },
      }),
      prisma.order.count({ where }),
    ])

    return NextResponse.json({
      orders: orders.map((order) => ({
        id: order.id,
        status: order.status,
        total: Number(order.total),
        currency: order.currency,
        placedAt: order.placedAt.toISOString(),
        paidAt: order.paidAt?.toISOString() ?? null,
        cancelledAt: order.cancelledAt?.toISOString() ?? null,
        items: order.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.product.name,
          productImage: getMainImageUrl(item.product.images) ?? null,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          subtotal: Number(item.subtotal),
        })),
        shippingAddress: {
          contactName: order.shippingAddress.contactName,
          phone: order.shippingAddress.phone,
          line1: order.shippingAddress.line1,
          line2: order.shippingAddress.line2,
          city: order.shippingAddress.city,
          state: order.shippingAddress.state,
          postalCode: order.shippingAddress.postalCode,
        },
        payment: order.payment
          ? {
              provider: order.payment.provider,
              amount: Number(order.payment.amount),
              status: order.payment.status,
              externalId: order.payment.externalId,
            }
          : null,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    })
  } catch (error) {
    console.error("Error fetching orders:", error)
    return NextResponse.json({ error: "Error fetching orders" }, { status: 500 })
  }
}