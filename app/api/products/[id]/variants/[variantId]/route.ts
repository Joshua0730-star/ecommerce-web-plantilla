import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/auth"
import { log, instrument } from "@/lib/logger"
import { z } from "zod"
import { invalidateProductsCache, invalidateProductCache } from "@/lib/cache/product-cache"

const UpdateVariantSchema = z.object({
  color: z.string().optional(),
  size: z.string().optional(),
  sku: z.string().optional(),
  price: z.number().positive().optional(),
  isActive: z.boolean().optional(),
  quantity: z.number().int().min(0).optional(),
})

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  const inst = instrument("api.getVariant")
  try {
    const { variantId } = await params

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        inventory: true,
        images: { orderBy: { sortOrder: "asc" } },
        product: { select: { id: true, name: true, slug: true } },
      },
    })

    if (!variant) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 })
    }

    return NextResponse.json({
      variant: {
        ...variant,
        price: variant.price ? Number(variant.price) : null,
        stock: (variant.inventory?.quantity || 0) - (variant.inventory?.reserved || 0),
      },
    })
  } catch (error) {
    log.error("Failed to get variant", { error: (error as Error).message })
    return inst.error(error as Error)
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  const auth = await requireAuth()
  if (auth instanceof NextResponse) return auth
  if (auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const inst = instrument("api.updateVariant")
  try {
    const { variantId } = await params
    const body = await request.json()
    const data = UpdateVariantSchema.parse(body)

    const updateData: any = {}
    if (data.color !== undefined) updateData.color = data.color
    if (data.size !== undefined) updateData.size = data.size
    if (data.sku !== undefined) updateData.sku = data.sku
    if (data.price !== undefined) updateData.price = String(data.price)
    if (data.isActive !== undefined) updateData.isActive = data.isActive

    const variant = await prisma.productVariant.update({
      where: { id: variantId },
      data: updateData,
      include: { inventory: true },
    })

    if (data.quantity !== undefined) {
      await prisma.inventory.update({
        where: { variantId },
        data: { quantity: data.quantity },
      })
    }

    log.info("Variant updated", { variantId })
    
    const variantWithProduct = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { productId: true },
    })
    if (variantWithProduct) {
      invalidateProductCache(variantWithProduct.productId)
      invalidateProductsCache()
    }
    
    return NextResponse.json({
      variant: {
        ...variant,
        price: variant.price ? Number(variant.price) : null,
        stock: data.quantity,
      },
    })
  } catch (error) {
    log.error("Failed to update variant", { error: (error as Error).message })
    return inst.error(error as Error)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  const auth = await requireAuth()
  if (auth instanceof NextResponse) return auth
  if (auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const inst = instrument("api.deleteVariant")
  try {
    const { variantId } = await params

    await prisma.productVariant.delete({
      where: { id: variantId },
    })

    const variantWithProduct = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { productId: true },
    })
    if (variantWithProduct) {
      invalidateProductCache(variantWithProduct.productId)
      invalidateProductsCache()
    }
    
    log.info("Variant deleted", { variantId })
    return NextResponse.json({ success: true })
  } catch (error) {
    log.error("Failed to delete variant", { error: (error as Error).message })
    return inst.error(error as Error)
  }
}