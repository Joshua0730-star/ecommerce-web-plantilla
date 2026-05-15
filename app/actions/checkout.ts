"use server"

import { randomUUID } from "crypto"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { stripe } from "@/lib/stripe"
import { getCartItems } from "@/app/actions/cart"
import { log } from "@/lib/logger"
import { normalizeToStripe } from "@/lib/utils/price"
import { notifyAdminPanel } from "@/lib/webhooks/admin-panel"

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

  const subtotal = Math.round(items.reduce((acc, item) => {
    return acc + item.price * item.quantity
  }, 0))

  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const total = subtotal + shipping + tax

  const lineItems = items.map((item) => ({
    unit_amount: normalizeToStripe(item.price),
    name: item.name,
    image: item.image || "",
    productId: item.productId,
    color: item.selectedColor,
    size: item.selectedSize,
    quantity: item.quantity,
  }))

  log.debug("Stripe line items", {
    items: lineItems.map(li => ({
      name: li.name,
      unit_amount: li.unit_amount,
      quantity: li.quantity,
    })),
  })

  if (shipping > 0) {
    lineItems.push({
      unit_amount: normalizeToStripe(shipping),
      name: "Envío",
      image: "",
      productId: "",
      color: "",
      size: "",
      quantity: 1,
    })
  }

  lineItems.push({
    unit_amount: normalizeToStripe(tax),
    name: "IVA (19%)",
    image: "",
    productId: "",
    color: "",
    size: "",
    quantity: 1,
  })

  const orderId = randomUUID()

  let existingCustomers
  try {
    existingCustomers = await stripe.customers.list({
      email: user.email!,
      limit: 1,
    })
  } catch (err) {
    log.error("Failed to list Stripe customers", { error: (err as Error).message })
    return { success: false, error: "Error al verificar el cliente de pago. Intenta de nuevo." }
  }

  let customerId = existingCustomers.data[0]?.id

  if (!customerId) {
    try {
      const customer = await stripe.customers.create({
        email: user.email!,
        name: user.name!,
        metadata: { userId: user.id },
      })
      customerId = customer.id
    } catch (err) {
      log.error("Failed to create Stripe customer", { error: (err as Error).message })
      return { success: false, error: "Error al crear el cliente de pago. Intenta de nuevo." }
    }
  }

  let session
  try {
    const body = new URLSearchParams()
    body.set("mode", "payment")
    body.set("customer", customerId)
    body.set("payment_method_types[0]", "card")
    body.set("success_url", `${process.env.NEXT_PUBLIC_APP_URL}/checkout/confirmation?session_id={CHECKOUT_SESSION_ID}`)
    body.set("cancel_url", `${process.env.NEXT_PUBLIC_APP_URL}/checkout?canceled=true`)
    body.set("expires_at", String(Math.floor(Date.now() / 1000) + 30 * 60))
    body.set("metadata[orderId]", orderId)
    body.set("metadata[userId]", user.id)

    lineItems.forEach((li, i) => {
      body.set(`line_items[${i}][price_data][currency]`, "cop")
      body.set(`line_items[${i}][price_data][product_data][name]`, li.name)
      body.set(`line_items[${i}][price_data][unit_amount]`, String(li.unit_amount))
      body.set(`line_items[${i}][quantity]`, String(li.quantity))
    })

    const bodyString = body.toString()

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: bodyString,
    })

    const payload = await res.json()

    if (!res.ok) {
      log.error("Stripe API error", { status: res.status, error: payload?.error?.message })
      return {
        success: false,
        error: `Error de Stripe: ${payload?.error?.message || "Error desconocido"}`,
      }
    }

    session = { id: payload.id, url: payload.url, amount_total: payload.amount_total, currency: payload.currency, status: payload.status }
  } catch (err) {
    log.error("Failed to create Stripe checkout session", { error: (err as Error).message })
    return { success: false, error: "Error al crear la sesión de pago. Intenta de nuevo." }
  }

  log.debug("Stripe session created", {
    sessionId: session.id,
    sessionUrl: session.url,
    amountTotal: session.amount_total,
    currency: session.currency,
    status: session.status,
  })

  if (!session.url) {
    log.error("Stripe session URL is null", { sessionId: session.id })
    return {
      success: false,
      error: "No se pudo generar el enlace de pago. Intenta de nuevo.",
    }
  }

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

  try {
    await prisma.$transaction(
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

        await tx.order.create({
          data: {
            id: orderId,
            userId: user.id,
            status: "PENDING",
            total,
            currency: "COP",
            shippingAddressId: shippingAddress.id,
            billingAddressId: shippingAddress.id,
            items: {
              create: items.map((item) => {
                const product = productMap.get(item.productId)
                const matchingVariant = product?.variants.find(
                  (v) => v.color === item.selectedColor && v.size === item.selectedSize
                )
                return {
                  productId: item.productId,
                  variantId: matchingVariant?.id || null,
                  quantity: item.quantity,
                  unitPrice: item.price,
                  subtotal: Number((item.price * item.quantity).toFixed(2)),
                  currency: "COP",
                }
              }),
            },
          },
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
            orderId,
            amount: total,
            currency: "COP",
            provider: "STRIPE",
            status: "PENDING",
            externalId: session.id,
          },
        })

        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "ORDER_CREATED",
          },
        })
      },
      {
        isolationLevel: "Serializable",
        timeout: 15000,
      }
    )
  } catch (err) {
    log.error("Failed to create order in DB after Stripe session", {
      orderId,
      sessionId: session.id,
      error: (err as Error).message,
    })
    return {
      success: false,
      error: "Error al guardar la orden. Intenta de nuevo.",
    }
  }

  const duration = Date.now() - startTime
  log.info("Checkout session created", {
    orderId,
    stripeSessionId: session.id,
    stripeSessionUrl: session.url,
    userId: user.id,
    total,
    duration,
  })

  prisma.notification
    .create({
      data: {
        title: "Nuevo pedido",
        message: `Pedido #${orderId.slice(0, 8).toUpperCase()} por $${total.toLocaleString("es-CO")} COP - ${items.length} artículo${items.length > 1 ? "s" : ""}`,
        type: "ORDER",
        link: "/orders",
      },
    })
    .then((notification) => {
      void notifyAdminPanel({
        type: "notification.created",
        data: notification,
      })
      void notifyAdminPanel({
        type: "order.created",
        data: { id: orderId, total, itemCount: items.length },
      })
    })
    .catch(() => { })

  return {
    success: true,
    checkoutUrl: session.url,
    orderId,
  }
}
