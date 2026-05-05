import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")
  const search = searchParams.get("search")
  const minPrice = searchParams.get("minPrice")
  const maxPrice = searchParams.get("maxPrice")
  const isNew = searchParams.get("isNew")
  const isBestseller = searchParams.get("isBestseller")
  const limit = parseInt(searchParams.get("limit") || "50")
  const offset = parseInt(searchParams.get("offset") || "0")

  const where: any = { isActive: true }

  if (category) {
    where.category = category
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ]
  }

  if (minPrice || maxPrice) {
    where.price = {}
    if (minPrice) where.price.gte = parseFloat(minPrice)
    if (maxPrice) where.price.lte = parseFloat(maxPrice)
  }

  if (isNew === "true") where.isNew = true
  if (isBestseller === "true") where.isBestseller = true

  try {
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: "desc" },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: {
            where: { isActive: true },
            include: { 
              inventory: true,
              images: { orderBy: { sortOrder: "asc" } },
            },
          },
        },
      }),
      prisma.product.count({ where }),
    ])

    return NextResponse.json({
      products: products.map((p) => {
        const colors = [...new Set(p.variants.filter(v => v.color).map(v => v.color!))]
        const sizes = [...new Set(p.variants.filter(v => v.size).map(v => v.size!))]
        const stock = p.variants.reduce(
          (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
          0
        )
        
        const productImages = p.images.map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt,
          sortOrder: img.sortOrder,
        }))
        
        const variantImages = p.variants.flatMap((v) =>
          v.images.map((img) => ({
            id: img.id,
            url: img.url,
            alt: img.color || v.color || null,
            sortOrder: img.sortOrder,
          }))
        )
        
        const allImages = productImages.length > 0 ? productImages : variantImages
        
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          slug: p.slug,
          description: p.description,
          price: Number(p.price),
          currency: p.currency,
          category: p.category,
          material: p.material,
          colors,
          sizes,
          features: p.features,
          isNew: p.isNew,
          isLimited: p.isLimited,
          isBestseller: p.isBestseller,
          originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
          stock,
          images: allImages,
        }
      }),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    })
  } catch (error) {
    console.error("Error fetching products:", error)
    return NextResponse.json({ error: "Error fetching products" }, { status: 500 })
  }
}