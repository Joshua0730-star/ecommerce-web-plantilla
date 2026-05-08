"use server"

import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { stripe } from "@/lib/stripe"
import { getCartItems } from "@/app/actions/cart"
import { log } from "@/lib/logger"

const shippingSchema = z.object({
  firstName: z.string().min(1, "Nombre requerido").max(80),
  lastName: z.string().min(1, "Apellido requerido").max(80),
  email: z.string().email("Email inválido"),
  phone: z.string().min(5, "Teléfono requerido").max(30),
  address: z.string().min(5, "Dirección requerida").max(200),
  city: z.string().min(2, "Ciudad requerida").max(100),
  state: z.string().max(100).optional().default(""),
  zipCode: z.string().max(20).optional().default(""),
  country: z.string().max(60).optional().default("CO"),
  notes: z.string().max(500).optional(),
})

export type ShippingData = z.infer<typeof shippingSchema>

export type CheckoutResult =
  | { success: true; checkoutUrl: string; orderId: string }
  | { success: false; error: string; details?: Record<string, string[]> }

export async function verifyStock(): Promise<
  | { success: true; items: Awaited<ReturnType<typeof getCartItems>> }
  | { success: false; error: string }
> {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return { success: false, error: "Debes iniciar sesión para continuar" }
  }

  const items = await getCartItems()
  if (items.length === 0) {
    return { success: false, error: "Tu carrito está vacío" }
  }

  const productIds = [...new Set(items.map((item) => item.productId))]

  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      isActive: true,
    },
    include: {
      variants: {
        where: { isActive: true },
        include: {
          inventory: { select: { quantity: true, reserved: true } },
        },
      },
    },
  })

  const productMap = new Map(products.map((p) => [p.id, p]))

  for (const item of items) {
    const product = productMap.get(item.productId)
    if (!product) {
      return {
        success: false,
        error: `Producto "${item.name}" ya no está disponible`,
      }
    }

    const matchingVariant = product.variants.find(
      (v) => v.color === item.selectedColor && v.size === item.selectedSize
    )

    if (!matchingVariant) {
      return {
        success: false,
        error: `La variante ${item.selectedColor} - ${item.selectedSize} de "${item.name}" ya no está disponible`,
      }
    }

    const available =
      (matchingVariant.inventory?.quantity ?? 0) -
      (matchingVariant.inventory?.reserved ?? 0)

    if (available < item.quantity) {
      return {
        success: false,
        error: `Stock insuficiente para "${item.name}" (${item.selectedColor} - ${item.selectedSize}). Disponible: ${available}`,
      }
    }
  }

  return { success: true, items }
}

function normalizeCountryCode(country: string) {
  const normalized = country.trim().toUpperCase()
  if (normalized === "COLOMBIA") return "CO"
  if (normalized.length === 2) return normalized
  return "CO"
}

export async function createCheckoutSession(
  shippingData: ShippingData
): Promise<CheckoutResult> {
  const startTime = Date.now()

  const user = await getCurrentUserFromCookies()
  if (!user) {
    return { success: false, error: "No autenticado" }
  }

  const parsed = shippingSchema.safeParse(shippingData)
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos de envío inválidos",
      details: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    }
  }

  const stockCheck = await verifyStock()
  if (!stockCheck.success) {
    return { success: false, error: stockCheck.error }
  }

  const items = stockCheck.items

  const productIds = [...new Set(items.map((item) => item.productId))]
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    include: {
      variants: {
        where: { isActive: true },
        include: { inventory: { select: { quantity: true, reserved: true } } },
      },
    },
  })

  const productMap = new Map(products.map((p) => [p.id, p]))

  const subtotal = Math.round(items.reduce((acc, item) => {
    return acc + Math.round(item.price) * item.quantity
  }, 0))

  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const total = subtotal + shipping + tax

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const shippingAddress = await tx.address.create({
          data: {
            userId: user.id,
            label: "Envío",
            contactName: `${parsed.data.firstName} ${parsed.data.lastName}`,
            phone: parsed.data.phone,
            line1: parsed.data.address,
            line2: parsed.data.notes || null,
            city: parsed.data.city,
            state: parsed.data.state,
            postalCode: parsed.data.zipCode || null,
            countryCode: normalizeCountryCode(parsed.data.country),
          },
        })

        const order = await tx.order.create({
          data: {
            userId: user.id,
            status: "PENDING",
            total,
            currency: "COP",
            shippingAddressId: shippingAddress.id,
            billingAddressId: shippingAddress.id,
            items: {
              create: items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.price,
                subtotal: Number((item.price * item.quantity).toFixed(2)),
                currency: "COP",
              })),
            },
          },
          include: { items: true },
        })

        for (const item of items) {
          const product = productMap.get(item.productId)
          if (!product) continue

          const matchingVariant = product.variants.find(
            (v) => v.color === item.selectedColor && v.size === item.selectedSize
          )

          if (matchingVariant) {
            await tx.inventory.update({
              where: { variantId: matchingVariant.id },
              data: { reserved: { increment: item.quantity } },
            })
          }
        }

        await tx.payment.create({
          data: {
            orderId: order.id,
            amount: total,
            currency: "COP",
            provider: "STRIPE",
            status: "PENDING",
          },
        })

        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "ORDER_CREATED",
          },
        })

        return order
      },
      {
        isolationLevel: "Serializable",
        timeout: 15000,
      }
    )

    const lineItems = items.map((item) => ({
      price_data: {
        currency: "cop",
        product_data: {
          name: item.name,
          images: item.image ? [item.image] : [],
          metadata: {
            productId: item.productId,
            color: item.selectedColor,
            size: item.selectedSize,
          },
        },
        unit_amount: Math.round(item.price),
      },
      quantity: item.quantity,
    }))

    if (shipping > 0) {
      lineItems.push({
        price_data: {
          currency: "cop",
          product_data: {
            name: "Envío",
            images: [],
            metadata: { productId: "", color: "", size: "" },
          },
          unit_amount: Math.round(shipping),
        },
        quantity: 1,
      })
    }

    lineItems.push({
      price_data: {
        currency: "cop",
        product_data: {
          name: "IVA (19%)",
          images: [],
          metadata: { productId: "", color: "", size: "" },
        },
        unit_amount: Math.round(tax),
      },
      quantity: 1,
    })

    const existingCustomers = await stripe.customers.list({
      email: user.email!,
      limit: 1,
    })
    let customerId = existingCustomers.data[0]?.id

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email!,
        name: user.name!,
        metadata: { userId: user.id },
      })
      customerId = customer.id
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer: customerId,
      line_items: lineItems,
      metadata: {
        orderId: result.id,
        userId: user.id,
      },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/checkout/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/checkout?canceled=true`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    })

    await prisma.payment.update({
      where: { orderId: result.id },
      data: { externalId: session.id },
    })

    const duration = Date.now() - startTime
    log.info("Checkout session created", {
      orderId: result.id,
      stripeSessionId: session.id,
      userId: user.id,
      total,
      duration,
    })

    return {
      success: true,
      checkoutUrl: session.url!,
      orderId: result.id,
    }
  } catch (error) {
    const errorMessage = (error as Error).message || "Error desconocido"
    log.error("Checkout session creation failed", {
      userId: user.id,
      error: errorMessage,
      stack: (error as Error).stack,
    })
    return {
      success: false,
      error: `No se pudo crear la sesión de pago: ${errorMessage}`,
    }
  }
}
