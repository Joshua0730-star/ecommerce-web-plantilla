import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { productService } from "@/lib/services/product.service"
import { getMainImageUrl } from "@/lib/utils/image"
import { rateLimit } from "@/lib/rate-limit"
import { log } from "@/lib/logger"

const ProductQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  colors: z.string().optional(),
  sizes: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
  sort: z.enum(["price_asc", "price_desc", "newest", "name"]).optional().default("newest"),
})

export async function GET(request: NextRequest) {
  const startTime = Date.now()

  try {
    const ip = request.headers.get("x-forwarded-for") ?? "anonymous"
    const { success } = await rateLimit.limit(ip)

    if (!success) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      )
    }

    const params = ProductQuerySchema.parse({
      search: request.nextUrl.searchParams.get("search"),
      category: request.nextUrl.searchParams.get("category"),
      minPrice: request.nextUrl.searchParams.get("minPrice"),
      maxPrice: request.nextUrl.searchParams.get("maxPrice"),
      colors: request.nextUrl.searchParams.get("colors"),
      sizes: request.nextUrl.searchParams.get("sizes"),
      cursor: request.nextUrl.searchParams.get("cursor"),
      limit: request.nextUrl.searchParams.get("limit"),
      sort: request.nextUrl.searchParams.get("sort"),
    })

    const filters = {
      search: params.search,
      category: params.category,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      colors: params.colors?.split(",").filter(Boolean),
      sizes: params.sizes?.split(",").filter(Boolean),
    }

    const result = await productService.getProducts({
      cursor: params.cursor,
      limit: params.limit,
      filters,
      sortBy: params.sort,
    })

    if (!result.success || !result.data) {
      throw result.error
    }

    const { data, nextCursor, hasMore } = result.data

    const products = data.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
      category: p.category,
      material: p.material,
      colors: p.colors || [],
      sizes: p.sizes || [],
      isActive: p.isActive,
      isNew: p.isNew,
      isBestseller: p.isBestseller,
      isLimited: p.isLimited,
      image: getMainImageUrl(p.images) || null,
      stock: p.stock || 0,
      rating: 0,
      reviewsCount: p._count?.reviews || 0,
    }))

    const duration = Date.now() - startTime
    log.info("Products fetched", {
      count: products.length,
      hasMore,
      cursor: nextCursor,
      duration,
    })

    const response = NextResponse.json({
      products,
      pagination: {
        nextCursor,
        hasMore,
        limit: params.limit,
      },
    })

    response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120")
    response.headers.set("X-Response-Time", `${duration}ms`)

    return response
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: error.errors },
        { status: 400 }
      )
    }

    log.error("Failed to fetch products", { error: (error as Error).message })
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}