import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/auth"
import { log, instrument } from "@/lib/logger"
import { z } from "zod"
import { invalidateProductsCache, invalidateProductCache } from "@/lib/cache/product-cache"

const BulkCreateVariantsSchema = z.array(
  z.object({
    color: z.string().optional(),
    size: z.string().optional(),
    sku: z.string().optional(),
    price: z.number().positive().optional(),
    quantity: z.number().int().min(0).default(0),
    imageUrls: z.array(z.string()).optional(),
  })
)

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth()
  if (auth instanceof NextResponse) return auth
  if (auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const inst = instrument("api.bulkCreateVariants")
  try {
    const { id: productId } = await params
    const body = await request.json()
    const variantsData = BulkCreateVariantsSchema.parse(body)

    const variants = await prisma.$transaction(
      variantsData.map((v) =>
        prisma.productVariant.create({
          data: {
            productId,
            color: v.color || null,
            size: v.size || null,
            sku: v.sku,
            price: v.price ? String(v.price) : null,
            isActive: true,
            inventory: {
              create: { quantity: v.quantity },
            },
            images: v.imageUrls
              ? {
                  create: v.imageUrls.map((url, idx) => ({
                    url,
                    sortOrder: idx,
                  })),
                }
              : undefined,
          },
          include: { inventory: true },
        })
      )
    )

    log.info("Bulk variants created", {
      productId,
      count: variants.length,
      createdBy: auth.id,
    })

    invalidateProductCache(productId)
    invalidateProductsCache()

    return NextResponse.json({
      variants: variants.map((v) => ({
        id: v.id,
        color: v.color,
        size: v.size,
        sku: v.sku,
        price: v.price ? Number(v.price) : null,
        stock: v.inventory?.quantity || 0,
      })),
    })
  } catch (error) {
    log.error("Failed to bulk create variants", {
      error: (error as Error).message,
      productId: (await params).id,
    })
    return inst.error(error as Error)
  }
}