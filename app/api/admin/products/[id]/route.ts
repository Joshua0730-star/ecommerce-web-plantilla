import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { invalidateProductCache, invalidateProductsCache } from "@/lib/cache/product-cache"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  try {
    const { id } = await params

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          include: { inventory: true, images: true },
          orderBy: [{ color: "asc" }, { size: "asc" }],
        },
        _count: {
          select: { orderItems: true, reviews: true },
        },
      },
    })

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const totalStock = product.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const colors = [...new Set(product.variants.filter((v) => v.color).map((v) => v.color!))]
    const sizes = [...new Set(product.variants.filter((v) => v.size).map((v) => v.size!))]

    return NextResponse.json({
      product: {
        ...product,
        colors,
        sizes,
        stock: totalStock,
      },
    })
  } catch (error) {
    console.error("Error fetching product:", error)
    return NextResponse.json({ error: "Error al obtener producto" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()

    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        variants: { include: { inventory: true } },
      },
    })

    if (!existingProduct) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    const updateData: any = {}

    if (body.name !== undefined) {
      updateData.name = body.name
      updateData.slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    }
    if (body.sku !== undefined) updateData.sku = body.sku
    if (body.description !== undefined) updateData.description = body.description || null
    if (body.price !== undefined) updateData.price = body.price
    if (body.category !== undefined) updateData.category = body.category || null
    if (body.material !== undefined) updateData.material = body.material || null
    if (body.originalPrice !== undefined) updateData.originalPrice = body.originalPrice || null
    if (body.isActive !== undefined) updateData.isActive = body.isActive
    if (body.isNew !== undefined) updateData.isNew = body.isNew
    if (body.isBestseller !== undefined) updateData.isBestseller = body.isBestseller
    if (body.isLimited !== undefined) updateData.isLimited = body.isLimited
    if (body.features !== undefined) updateData.features = body.features

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        images: true,
        variants: { include: { inventory: true } },
      },
    })

    if (body.images && body.images.length > 0) {
      const existingUrls = existingProduct.images.map((img) => img.url)
      const newImages = body.images.filter((url: string) => !existingUrls.includes(url))

      if (newImages.length > 0) {
        await prisma.productImage.createMany({
          data: newImages.map((url: string, index: number) => ({
            productId: id,
            url,
            sortOrder: existingProduct.images.length + index,
          })),
        })
      }
    }

    if (body.variants && body.variants.length > 0) {
      for (const variant of body.variants) {
        if (variant.id) {
          await prisma.productVariant.update({
            where: { id: variant.id },
            data: {
              color: variant.color || null,
              size: variant.size || null,
              sku: variant.sku || null,
              price: variant.price ? parseFloat(variant.price) : null,
              isActive: variant.isActive !== false,
            },
          })

          if (variant.quantity !== undefined) {
            const existingInventory = await prisma.inventory.findUnique({
              where: { variantId: variant.id },
            })

            if (existingInventory) {
              await prisma.inventory.update({
                where: { variantId: variant.id },
                data: { quantity: variant.quantity },
              })
            } else {
              await prisma.inventory.create({
                data: {
                  variantId: variant.id,
                  quantity: variant.quantity,
                  reserved: 0,
                },
              })
            }
          }
        } else if (variant.color || variant.size) {
          const createdVariant = await prisma.productVariant.create({
            data: {
              productId: id,
              color: variant.color || null,
              size: variant.size || null,
              sku: variant.sku || null,
              price: variant.price ? parseFloat(variant.price) : null,
              isActive: true,
              inventory: variant.quantity > 0 ? {
                create: {
                  quantity: variant.quantity,
                  reserved: 0,
                },
              } : undefined,
            },
          })
        }
      }
    }

    invalidateProductCache(id)
    invalidateProductsCache()

    const updatedProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          include: { inventory: true },
          orderBy: [{ color: "asc" }, { size: "asc" }],
        },
      },
    })

    const totalStock = updatedProduct!.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const colors = [...new Set(updatedProduct!.variants.filter((v) => v.color).map((v) => v.color!))]
    const sizes = [...new Set(updatedProduct!.variants.filter((v) => v.size).map((v) => v.size!))]

    return NextResponse.json({
      product: {
        ...updatedProduct,
        colors,
        sizes,
        stock: totalStock,
      },
    })
  } catch (error) {
    console.error("Error updating product:", error)
    return NextResponse.json({ error: "Error al actualizar producto" }, { status: 500 })
  }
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

    invalidateProductCache(id)
    invalidateProductsCache()

    return NextResponse.json({
      success: true,
      message: hardDelete ? "Producto eliminado permanentemente" : "Producto desactivado",
    })
  } catch (error) {
    console.error("Error deleting product:", error)
    return NextResponse.json({ error: "Error al eliminar producto" }, { status: 500 })
  }
}