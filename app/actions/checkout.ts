"use server"

import { randomUUID } from "crypto"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { buildCheckoutUrl } from "@/lib/wompi"
import { getCartItems } from "@/app/actions/cart"
import { log } from "@/lib/logger"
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
  | { success: true; checkoutUrl: string; orderId: string; reference: string }
  | { success: false; error: string; details?: Record<string, string[]> }

export async function verifyStock(): Promise<
  | { success: true; items: Awaited<ReturnType<typeof getCartItems>> }
  | { success: false; error: string }
> {
  const user = await getCurrentUserFromCookies()
  if (!user) return { success: false, error: "Debes iniciar sesión para continuar" }

  const items = await getCartItems()
  if (items.length === 0) return { success: false, error: "Tu carrito está vacío" }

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

  for (const item of items) {
    const product = productMap.get(item.productId)
    if (!product) return { success: false, error: `Producto "${item.name}" ya no está disponible` }

    const matchingVariant = product.variants.find(
      (v) => v.color === item.selectedColor && v.size === item.selectedSize,
    )
    if (!matchingVariant) {
      return {
        success: false,
        error: `La variante ${item.selectedColor} - ${item.selectedSize} de "${item.name}" ya no está disponible`,
      }
    }

    const available =
      (matchingVariant.inventory?.quantity ?? 0) - (matchingVariant.inventory?.reserved ?? 0)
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

/**
 * Crea Order(PENDING) + Payment(PENDING, WOMPI), reserva inventario y devuelve la URL del Web Checkout de Wompi.
 * El usuario es redirigido a checkout.wompi.co para pagar (tarjeta, Nequi, PSE, Bancolombia Transfer).
 * El estado final lo confirma el webhook /api/webhooks/wompi y/o /api/payments/confirm.
 */
export async function createCheckoutSession(shippingData: ShippingData): Promise<CheckoutResult> {
  const startTime = Date.now()

  const user = await getCurrentUserFromCookies()
  if (!user) return { success: false, error: "No autenticado" }

  const parsed = shippingSchema.safeParse(shippingData)
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos de envío inválidos",
      details: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    }
  }

  const stockCheck = await verifyStock()
  if (!stockCheck.success) return { success: false, error: stockCheck.error }
  const items = stockCheck.items

  const subtotal = Math.round(items.reduce((acc, item) => acc + item.price * item.quantity, 0))
  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const total = subtotal + shipping + tax
  const amountInCents = total * 100

  const orderId = randomUUID()
  const reference = orderId // referencia única para Wompi

  // Construir URL de retorno (página de confirmación)
  const redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}/checkout/confirmation?orderId=${orderId}`

  let checkoutUrl: string
  try {
    checkoutUrl = buildCheckoutUrl({
      reference,
      amountInCents,
      redirectUrl,
      customerEmail: user.email!,
      customerFullName: `${parsed.data.firstName} ${parsed.data.lastName}`.trim(),
      customerPhoneNumber: parsed.data.phone,
    })
  } catch (err) {
    log.error("Failed to build Wompi checkout URL", { error: (err as Error).message })
    return { success: false, error: "Error al iniciar el pago. Verifica las credenciales de Wompi." }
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
                  (v) => v.color === item.selectedColor && v.size === item.selectedSize,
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
            (v) => v.color === item.selectedColor && v.size === item.selectedSize,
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
            provider: "WOMPI",
            status: "PENDING",
            externalId: reference, // se actualiza con transactionId al recibir webhook
          },
        })

        await tx.auditLog.create({
          data: { userId: user.id, action: "ORDER_CREATED" },
        })
      },
      { isolationLevel: "Serializable", timeout: 15000 },
    )
  } catch (err) {
    log.error("Failed to create order in DB", { orderId, error: (err as Error).message })
    return { success: false, error: "Error al guardar la orden. Intenta de nuevo." }
  }

  const duration = Date.now() - startTime
  log.info("Checkout session created (Wompi)", {
    orderId,
    reference,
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
      void notifyAdminPanel({ type: "notification.created", data: notification })
      void notifyAdminPanel({
        type: "order.created",
        data: { id: orderId, total, itemCount: items.length, provider: "WOMPI" },
      })
    })
    .catch(() => {})

  return { success: true, checkoutUrl, orderId, reference }
}
