import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { invalidateProductsCache, invalidateProductCache } from "@/lib/cache/product-cache"

export async function GET(request: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")
  const isActive = searchParams.get("isActive")
  const search = searchParams.get("search")

  const where: any = {}

  if (category) where.category = category
  if (isActive !== null) where.isActive = isActive === "true"
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
    ]
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        include: { inventory: { select: { quantity: true, reserved: true } } },
      },
      _count: {
        select: { orderItems: true, reviews: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const productsWithStock = products.map((p) => {
    const totalStock = p.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const colors = [...new Set(p.variants.filter(v => v.color).map(v => v.color!))]
    const sizes = [...new Set(p.variants.filter(v => v.size).map(v => v.size!))]
    return {
      ...p,
      colors,
      sizes,
      inventory: { quantity: totalStock, reserved: 0 },
    }
  })

  return NextResponse.json({ products: productsWithStock })
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const body = await request.json()

  const productData: any = {
    sku: body.sku,
    name: body.name,
    slug: body.slug,
    description: body.description,
    price: body.price,
    category: body.category,
    material: body.material,
    features: body.features || [],
    isActive: body.isActive ?? true,
    isNew: body.isNew ?? false,
    isLimited: body.isLimited ?? false,
    originalPrice: body.originalPrice,
  }

  if (body.images?.length) {
    productData.images = {
      create: body.images.map((url: string, index: number) => ({
        url,
        sortOrder: index,
      })),
    }
  }

  const product = await prisma.product.create({
    data: productData,
    include: {
      images: true,
      variants: { include: { inventory: true } },
    },
  })

  const colors = [...new Set(body.colors || [])]
  const sizes = [...new Set(body.sizes || [])]

  if (colors.length > 0 || sizes.length > 0) {
    const variantsToCreate: any[] = []

    if (colors.length > 0 && sizes.length > 0) {
      for (const color of colors) {
        for (const size of sizes) {
          variantsToCreate.push({
            productId: product.id,
            color,
            size,
            isActive: true,
            inventory: {
              create: {
                quantity: body.quantityPerVariant || body.quantity || 0,
                reserved: 0,
              },
            },
          })
        }
      }
    } else if (colors.length > 0) {
      for (const color of colors) {
        variantsToCreate.push({
          productId: product.id,
          color,
          isActive: true,
          inventory: {
            create: {
              quantity: body.quantityPerVariant || body.quantity || 0,
              reserved: 0,
            },
          },
        })
      }
    } else if (sizes.length > 0) {
      for (const size of sizes) {
        variantsToCreate.push({
          productId: product.id,
          size,
          isActive: true,
          inventory: {
            create: {
              quantity: body.quantityPerVariant || body.quantity || 0,
              reserved: 0,
            },
          },
        })
      }
    }

    if (variantsToCreate.length > 0) {
      await prisma.productVariant.createMany({ data: variantsToCreate })
    }
  }

  const updatedProduct = await prisma.product.findUnique({
    where: { id: product.id },
    include: {
      images: true,
      variants: { include: { inventory: true } },
    },
  })

  invalidateProductsCache()

  return NextResponse.json({ product: updatedProduct }, { status: 201 })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  try {
    const { id } = await params
    const searchParams = new URL(request.url).searchParams
    const hardDelete = searchParams.get("hard") === "true"

    if (hardDelete) {
      await prisma.product.delete({ where: { id } })
    } else {
      await prisma.product.update({
        where: { id },
        data: { isActive: false },
      })
    }

    invalidateProductsCache()

    return NextResponse.json({ success: true, message: hardDelete ? "Producto eliminado permanentemente" : "Producto desactivado" })
  } catch (error) {
    console.error("Error deleting product:", error)
    return NextResponse.json({ error: "Error al eliminar producto" }, { status: 500 })
  }
}