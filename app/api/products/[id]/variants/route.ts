import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/auth"
import { log, instrument } from "@/lib/logger"
import { invalidateProductsCache, invalidateProductCache } from "@/lib/cache/product-cache"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const inst = instrument("api.getProductVariants")
  try {
    const { id: productId } = await params

    const variants = await prisma.productVariant.findMany({
      where: { productId, isActive: true },
      include: {
        inventory: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ color: "asc" }, { size: "asc" }],
    })

    const variantsWithStock = variants.map((v) => ({
      ...v,
      stock: (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      price: v.price ? Number(v.price) : null,
    }))

    return NextResponse.json({ variants: variantsWithStock })
  } catch (error) {
    log.error("Failed to get variants", { error: (error as Error).message, productId: (await params).id })
    return inst.error(error as Error)
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth()
  if (auth instanceof NextResponse) return auth
  if (auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const inst = instrument("api.createVariant")
  try {
    const { id: productId } = await params
    const body = await request.json()
    const { color, size, sku, price, quantity = 0 } = body

    if (!color && !size) {
      return NextResponse.json(
        { error: "Color or size is required" },
        { status: 400 }
      )
    }

    const variant = await prisma.productVariant.create({
      data: {
        productId,
        color: color || null,
        size: size || null,
        sku,
        price: price ? String(price) : null,
        isActive: true,
        inventory: {
          create: { quantity },
        },
      },
      include: { inventory: true },
    })

    log.info("Variant created", { variantId: variant.id, productId })
    
    invalidateProductCache(productId)
    invalidateProductsCache()
    
    return NextResponse.json({
      variant: {
        ...variant,
        price: variant.price ? Number(variant.price) : null,
        stock: quantity,
      },
    })
  } catch (error) {
    log.error("Failed to create variant", { error: (error as Error).message })
    return inst.error(error as Error)
  }
}