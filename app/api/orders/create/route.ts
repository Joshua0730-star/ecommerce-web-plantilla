import { type NextRequest, NextResponse } from "next/server"
import { ipAddress } from "@vercel/functions";
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { log } from "@/lib/logger"
import { enqueueOrderProcessing } from "@/lib/queue"

const addressSchema = z.object({
  address: z.string().min(5).max(200),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100).optional().default("N/A"),
  zipCode: z.string().max(20).optional().default(""),
  country: z.string().min(2).max(60).default("CO"),
  notes: z.string().max(500).optional(),
})

const orderItemSchema = z.object({
  id: z.string().min(1),
  quantity: z.number().int().positive().max(99),
})

const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1),
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  customerInfo: z
    .object({
      firstName: z.string().min(1).max(80),
      lastName: z.string().min(1).max(80),
      phone: z.string().min(5).max(30),
      email: z.string().email(),
    })
    .optional(),
  totals: z
    .object({
      shipping: z.number().min(0).default(0),
      tax: z.number().min(0).default(0),
      total: z.number().min(0),
    })
    .optional(),
})

function normalizeCountryCode(country: string) {
  const normalized = country.trim().toUpperCase()
  if (normalized === "COLOMBIA") return "CO"
  if (normalized.length === 2) return normalized
  return "CO"
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()

  const user = await getCurrentUserFromCookies()
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 })
  }

  const raw = await request.json().catch(() => null)
  const parsed = createOrderSchema.safeParse(raw)

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload inválido", issues: parsed.error.flatten() },
      { status: 400 },
    )
  }

  const { items, shippingAddress, billingAddress, totals } = parsed.data
  const productIds = [...new Set(items.map((item) => item.id))]

  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      isActive: true,
    },
    include: {
      variants: {
        where: { isActive: true },
        include: { inventory: { select: { quantity: true, reserved: true } } },
      },
    },
  })

  if (products.length !== productIds.length) {
    return NextResponse.json({ error: "Hay productos inválidos o inactivos en el carrito" }, { status: 400 })
  }

  const productMap = new Map(products.map((p) => [p.id, p]))

  for (const item of items) {
    const product = productMap.get(item.id)
    if (!product) {
      return NextResponse.json({ error: `Producto no encontrado: ${item.id}` }, { status: 400 })
    }

    const totalStock = product.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const available = totalStock

    if (available < item.quantity) {
      return NextResponse.json(
        {
          error: `Stock insuficiente para ${product.name}`,
          requested: item.quantity,
          available,
        },
        { status: 409 },
      )
    }
  }

  const itemsSubtotal = items.reduce((acc, item) => {
    const product = productMap.get(item.id)!
    return acc + Number(product.price) * item.quantity
  }, 0)

  const shipping = totals?.shipping ?? 0
  const tax = totals?.tax ?? 0
  const expectedTotal = Number((itemsSubtotal + shipping + tax).toFixed(2))

  if (totals && Math.abs(totals.total - expectedTotal) > 0.01) {
    return NextResponse.json(
      {
        error: "Total inconsistente",
        expectedTotal,
        providedTotal: totals.total,
      },
      { status: 400 },
    )
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const shippingAddressRecord = await tx.address.create({
        data: {
          userId: user.id,
          label: "Envío",
          line1: shippingAddress.address,
          line2: shippingAddress.notes,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postalCode: shippingAddress.zipCode || null,
          countryCode: normalizeCountryCode(shippingAddress.country),
        },
      })

      const billingInput = billingAddress ?? shippingAddress
      const billingAddressRecord = await tx.address.create({
        data: {
          userId: user.id,
          label: "Facturación",
          line1: billingInput.address,
          line2: billingInput.notes,
          city: billingInput.city,
          state: billingInput.state,
          postalCode: billingInput.zipCode || null,
          countryCode: normalizeCountryCode(billingInput.country),
        },
      })

      const order = await tx.order.create({
        data: {
          userId: user.id,
          status: "PENDING",
          total: expectedTotal,
          currency: "COP",
          shippingAddressId: shippingAddressRecord.id,
          billingAddressId: billingAddressRecord.id,
          items: {
            create: items.map((item) => {
              const product = productMap.get(item.id)!
              const unitPrice = Number(product.price)
              return {
                productId: product.id,
                quantity: item.quantity,
                unitPrice,
                subtotal: Number((unitPrice * item.quantity).toFixed(2)),
                currency: "COP",
              }
            }),
          },
        },
        include: { items: { include: { product: true } } },
      })

      for (const item of items) {
        const product = productMap.get(item.id)!
        const variant = product.variants[0]
        if (variant) {
          await tx.inventory.update({
            where: { variantId: variant.id },
            data: {
              reserved: { increment: item.quantity },
            },
          })
        }
      }

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "ORDER_CREATED",
          ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ipAddress(request) ?? null,
          userAgent: request.headers.get("user-agent") ?? null,
        },
      })

      return order
    }, {
      isolationLevel: "Serializable",
      timeout: 15000,
    })

    enqueueOrderProcessing({
      orderId: result.id,
      userId: user.id,
      email: user.email!,
      orderNumber: result.id.slice(0, 8).toUpperCase(),
      totalAmount: Number(result.total),
      items: result.items.map((item) => ({
        productName: item.product.name,
        quantity: item.quantity,
        price: Number(item.unitPrice),
      })),
    }).catch((err) => {
      log.error("Failed to enqueue order processing", {
        orderId: result.id,
        error: err.message,
      })
    })

    const duration = Date.now() - startTime
    log.info("Order created", {
      orderId: result.id,
      userId: user.id,
      total: expectedTotal,
      itemsCount: items.length,
      duration,
    })

    return NextResponse.json(
      {
        success: true,
        order: {
          id: result.id,
          status: result.status,
          total: Number(result.total),
          currency: result.currency,
          placedAt: result.placedAt,
          itemsCount: result.items.length,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    log.error("Order creation failed", {
      userId: user.id,
      error: (error as Error).message,
    })
    return NextResponse.json({ error: "No se pudo crear la orden" }, { status: 500 })
  }
}