import { prisma } from "@/lib/prisma"
import { log, instrument } from "@/lib/logger"

const UNRESERVE_TIMEOUT = 15 * 60 * 1000

export async function getVariantsWithInventory(productId: string) {
  const variants = await prisma.productVariant.findMany({
    where: { productId, isActive: true },
    include: {
      inventory: true,
      images: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: [{ color: "asc" }, { size: "asc" }],
  })

  return variants.map((variant) => ({
    ...variant,
    stock: (variant.inventory?.quantity || 0) - (variant.inventory?.reserved || 0),
  }))
}

export async function getVariantById(variantId: string) {
  return prisma.productVariant.findUnique({
    where: { id: variantId },
    include: {
      inventory: true,
      images: { orderBy: { sortOrder: "asc" } },
      product: true,
    },
  })
}

export async function checkVariantAvailability(variantId: string, requestedQuantity: number) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { inventory: true },
  })

  if (!variant || !variant.isActive) {
    return { available: false, reason: "Variant not found or inactive" }
  }

  const availableStock = (variant.inventory?.quantity || 0) - (variant.inventory?.reserved || 0)

  if (availableStock < requestedQuantity) {
    return {
      available: false,
      reason: "Insufficient stock",
      availableStock,
    }
  }

  return { available: true, availableStock }
}

export async function reserveVariantInventory(
  variantId: string,
  quantity: number,
  cartId: string
) {
  const inst = instrument("inventory.reserve", { variantId, quantity })

  try {
    const inventory = await prisma.inventory.findUnique({
      where: { variantId },
    })

    if (!inventory) {
      return inst.error(new Error("Inventory not found"))
    }

    const available = inventory.quantity - inventory.reserved

    if (available < quantity) {
      log.warn("Insufficient stock for reservation", {
        variantId,
        requested: quantity,
        available,
      })
      return inst.success(false)
    }

    await prisma.inventory.update({
      where: { variantId },
      data: { reserved: inventory.reserved + quantity },
    })

    log.info("Inventory reserved", { variantId, quantity, cartId })
    return inst.success(true)
  } catch (error) {
    return inst.error(error as Error)
  }
}

export async function releaseVariantInventory(variantId: string, quantity: number) {
  const inst = instrument("inventory.release", { variantId, quantity })

  try {
    const inventory = await prisma.inventory.findUnique({
      where: { variantId },
    })

    if (!inventory) {
      return inst.error(new Error("Inventory not found"))
    }

    const releaseAmount = Math.min(inventory.reserved, quantity)

    await prisma.inventory.update({
      where: { variantId },
      data: { reserved: inventory.reserved - releaseAmount },
    })

    log.info("Inventory released", { variantId, quantity: releaseAmount })
    return inst.success(true)
  } catch (error) {
    return inst.error(error as Error)
  }
}

export async function commitVariantInventorySale(variantId: string, quantity: number) {
  const inst = instrument("inventory.commit", { variantId, quantity })

  try {
    const inventory = await prisma.inventory.findUnique({
      where: { variantId },
    })

    if (!inventory) {
      return inst.error(new Error("Inventory not found"))
    }

    await prisma.$transaction([
      prisma.inventory.update({
        where: { variantId },
        data: {
          quantity: inventory.quantity - quantity,
          reserved: inventory.reserved - quantity,
        },
      }),
    ])

    log.info("Inventory committed (sold)", { variantId, quantity })
    return inst.success(true)
  } catch (error) {
    return inst.error(error as Error)
  }
}

export async function getTotalProductStock(productId: string) {
  const variants = await prisma.productVariant.findMany({
    where: { productId, isActive: true },
    include: { inventory: true },
  })

  return variants.reduce(
    (total, variant) =>
      total +
      ((variant.inventory?.quantity || 0) - (variant.inventory?.reserved || 0)),
    0
  )
}

export async function createVariantForProduct(data: {
  productId: string
  color?: string
  size?: string
  sku?: string
  price?: number
  isActive?: boolean
}) {
  return prisma.productVariant.create({
    data: {
      productId: data.productId,
      color: data.color || null,
      size: data.size || null,
      sku: data.sku,
      price: data.price ? String(data.price) : null,
      isActive: data.isActive ?? true,
      inventory: {
        create: { quantity: 0 },
      },
    },
    include: { inventory: true },
  })
}

export async function bulkCreateVariants(
  productId: string,
  variations: Array<{ color?: string; size?: string; sku?: string; price?: number }>
) {
  const inst = instrument("variants.bulkCreate", { productId, count: variations.length })

  try {
    const variants = await prisma.$transaction(
      variations.map((v) =>
        prisma.productVariant.create({
          data: {
            productId,
            color: v.color || null,
            size: v.size || null,
            sku: v.sku,
            price: v.price ? String(v.price) : null,
            isActive: true,
            inventory: {
              create: { quantity: 0 },
            },
          },
        })
      )
    )

    log.info("Bulk variants created", { productId, count: variants.length })
    return inst.success(variants)
  } catch (error) {
    return inst.error(error as Error)
  }
}