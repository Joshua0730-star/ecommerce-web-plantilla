import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  
  const category = searchParams.get("category")
  const isActive = searchParams.get("isActive") ?? "true"
  const search = searchParams.get("search")
  const sort = searchParams.get("sort") || "newest"
  const page = parseInt(searchParams.get("page") || "1")
  const limit = parseInt(searchParams.get("limit") || "20")

  const where: any = {
    isActive: isActive === "true",
  }

  if (category) where.category = category
  
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ]
  }

  const orderBy: any = sort === "price_asc" 
    ? { price: "asc" }
    : sort === "price_desc"
    ? { price: "desc" }
    : sort === "name"
    ? { name: "asc" }
    : { createdAt: "desc" }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        images: { 
          where: { sortOrder: 0 },
          take: 1,
        },
        inventory: true,
        reviews: {
          where: { isApproved: true },
          select: { rating: true },
        },
        _count: {
          select: { reviews: true },
        },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ])

  const productsWithAvg = products.map((p) => {
    const ratings = p.reviews.map((r) => r.rating)
    const avgRating = ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : 0

    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
      category: p.category,
      material: p.material,
      colors: p.colors,
      sizes: p.sizes,
      isActive: p.isActive,
      isNew: p.isNew,
      isLimited: p.isLimited,
      image: p.images[0]?.url || null,
      stock: p.inventory?.quantity || 0,
      rating: avgRating,
      reviewsCount: p._count.reviews,
    }
  })

  return NextResponse.json({
    products: productsWithAvg,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}