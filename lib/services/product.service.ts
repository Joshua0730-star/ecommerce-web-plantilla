import { unstable_cache } from "next/cache"
import { prisma } from "@/lib/prisma"
import { instrument } from "@/lib/logger"

function parseCursor(cursor: string): string {
  return Buffer.from(cursor, "base64").toString("utf-8")
}

function encodeCursor(id: string): string {
  return Buffer.from(id).toString("base64")
}

export interface ProductFilters {
  search?: string
  category?: string
  minPrice?: number
  maxPrice?: number
  colors?: string[]
  sizes?: string[]
  isActive?: boolean
  isBestseller?: boolean
  isNew?: boolean
  isLimited?: boolean
}

export interface ProductListParams {
  cursor?: string
  limit?: number
  filters?: ProductFilters
  sortBy?: "price_asc" | "price_desc" | "newest" | "name"
}

async function fetchProductsFromDb(params: ProductListParams = {}) {
  const { cursor, limit = 20, filters = {}, sortBy = "newest" } = params

  const orderBy = getSortOrder(sortBy)
  const prismaCursor = cursor ? parseCursor(cursor) : undefined
  const where = buildWhereClause(filters)

  const products = await prisma.product.findMany({
    where,
    cursor: prismaCursor ? { id: prismaCursor } : undefined,
    skip: prismaCursor ? 1 : 0,
    take: limit + 1,
    orderBy,
    include: {
      variants: {
        where: { isActive: true },
        include: {
          inventory: { select: { quantity: true, reserved: true } },
        },
      },
      images: {
        select: {
          id: true,
          url: true,
          alt: true,
          isMain: true,
          sortOrder: true,
        },
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
        take: 1,
      },
      _count: {
        select: {
          reviews: true,
          wishlistItems: true,
        },
      },
    },
  })

  const hasMore = products.length > limit
  const data = hasMore ? products.slice(0, -1) : products
  const nextCursor = hasMore && data.length > 0 ? encodeCursor(data[data.length - 1].id) : null

  const processedData = data.map((p) => {
    const totalStock = p.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const colors = [...new Set(p.variants.filter((v) => v.color).map((v) => v.color!))]
    const sizes = [...new Set(p.variants.filter((v) => v.size).map((v) => v.size!))]

    return {
      ...p,
      colors,
      sizes,
      inventory: { quantity: totalStock, reserved: 0 },
    }
  })

  return { data: processedData, nextCursor, hasMore }
}

const cachedGetProducts = unstable_cache(
  async (params: ProductListParams = {}) => fetchProductsFromDb(params),
  ["products"],
  { revalidate: 60, tags: ["products"] }
)

async function fetchProductBySlugFromDb(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      variants: {
        where: { isActive: true },
        include: {
          inventory: true,
          images: { orderBy: { sortOrder: "asc" } },
        },
        orderBy: [{ color: "asc" }, { size: "asc" }],
      },
      images: {
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
      },
      reviews: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      _count: {
        select: {
          reviews: true,
          wishlistItems: true,
          orderItems: true,
        },
      },
    },
  })
}

const cachedGetProductBySlug = unstable_cache(
  async (slug: string) => fetchProductBySlugFromDb(slug),
  ["product"],
  { revalidate: 60, tags: ["product"] }
)

async function fetchFeaturedProductsFromDb(limit: number = 6) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isBestseller: true,
    },
    include: {
      variants: {
        where: { isActive: true },
        include: {
          inventory: { select: { quantity: true, reserved: true } },
        },
      },
      images: {
        take: 1,
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
      },
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  })

  return products.map((p) => {
    const totalStock = p.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const colors = [...new Set(p.variants.filter((v) => v.color).map((v) => v.color!))]
    const sizes = [...new Set(p.variants.filter((v) => v.size).map((v) => v.size!))]
    return {
      ...p,
      colors,
      sizes,
      inventory: { quantity: totalStock },
    }
  })
}

const cachedGetFeaturedProducts = unstable_cache(
  async (limit: number = 6) => fetchFeaturedProductsFromDb(limit),
  ["featured-products"],
  { revalidate: 60, tags: ["featured-products"] }
)

async function fetchTrendingProductsFromDb(limit: number = 6) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isNew: true,
    },
    include: {
      variants: {
        where: { isActive: true },
        include: {
          inventory: { select: { quantity: true, reserved: true } },
        },
      },
      images: {
        take: 1,
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
      },
      _count: {
        select: { orderItems: true },
      },
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  })

  return products.map((p) => {
    const totalStock = p.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )
    const colors = [...new Set(p.variants.filter((v) => v.color).map((v) => v.color!))]
    const sizes = [...new Set(p.variants.filter((v) => v.size).map((v) => v.size!))]
    return {
      ...p,
      colors,
      sizes,
      inventory: { quantity: totalStock },
    }
  })
}

const cachedGetTrendingProducts = unstable_cache(
  async (limit: number = 6) => fetchTrendingProductsFromDb(limit),
  ["trending-products"],
  { revalidate: 60, tags: ["trending-products"] }
)

async function fetchFiltersFromDb() {
  const [categories, priceRange, variants] = await Promise.all([
    prisma.product.groupBy({
      by: ["category"],
      where: { isActive: true },
      _count: true,
    }),
    prisma.product.aggregate({
      where: { isActive: true },
      _min: { price: true },
      _max: { price: true },
    }),
    prisma.productVariant.findMany({
      where: { product: { isActive: true }, isActive: true },
      select: { color: true, size: true },
    }),
  ])

  const uniqueColors = [...new Set(variants.filter((v) => v.color).map((v) => v.color!))]
  const uniqueSizes = [...new Set(variants.filter((v) => v.size).map((v) => v.size!))]

  return {
    categories: categories.map((c) => ({ name: c.category, count: c._count })),
    priceRange: {
      min: priceRange._min.price ?? 0,
      max: priceRange._max.price ?? 1000,
    },
    colors: uniqueColors,
    sizes: uniqueSizes,
  }
}

const cachedGetFilters = unstable_cache(
  async () => fetchFiltersFromDb(),
  ["filters"],
  { revalidate: 300, tags: ["filters"] }
)

async function fetchCategoriesFromDb() {
  return prisma.product.groupBy({
    by: ["category"],
    where: { isActive: true },
    _count: true,
    orderBy: { _count: { id: "desc" } },
  })
}

const cachedGetCategories = unstable_cache(
  async () => fetchCategoriesFromDb(),
  ["categories"],
  { revalidate: 300, tags: ["categories"] }
)

export const productService = {
  async getProducts(params: ProductListParams = {}) {
    const inst = instrument("productService.getProducts")
    try {
      const result = await cachedGetProducts(params)
      return inst.success(result)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async getProductBySlug(slug: string) {
    const inst = instrument("productService.getProductBySlug", { slug })
    try {
      const product = await cachedGetProductBySlug(slug)
      return inst.success(product)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async getFeaturedProducts(limit: number = 6) {
    const inst = instrument("productService.getFeaturedProducts")
    try {
      const products = await cachedGetFeaturedProducts(limit)
      return inst.success(products)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async getTrendingProducts(limit: number = 6) {
    const inst = instrument("productService.getTrendingProducts")
    try {
      const products = await cachedGetTrendingProducts(limit)
      return inst.success(products)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async getProductsByCategory(category: string, params: ProductListParams = {}) {
    return this.getProducts({
      ...params,
      filters: { ...params.filters, category },
    })
  },

  async searchProducts(query: string, params: ProductListParams = {}) {
    return this.getProducts({
      ...params,
      filters: {
        ...params.filters,
        search: query,
      },
    })
  },

  async getCategories() {
    const inst = instrument("productService.getCategories")
    try {
      const categories = await cachedGetCategories()
      return inst.success(categories)
    } catch (error) {
      return inst.error(error as Error)
    }
  },

  async getFilters() {
    const inst = instrument("productService.getFilters")
    try {
      const filters = await cachedGetFilters()
      return inst.success(filters)
    } catch (error) {
      return inst.error(error as Error)
    }
  },
}

function getSortOrder(sortBy: ProductListParams["sortBy"]) {
  switch (sortBy) {
    case "price_asc":
      return { price: "asc" as const }
    case "price_desc":
      return { price: "desc" as const }
    case "name":
      return { name: "asc" as const }
    case "newest":
    default:
      return { createdAt: "desc" as const }
  }
}

function buildWhereClause(filters: ProductFilters) {
  const where: any = { isActive: filters.isActive !== false ? true : undefined }

  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
      { sku: { contains: filters.search, mode: "insensitive" } },
    ]
  }

  if (filters.category) {
    where.category = filters.category
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      ...(filters.minPrice !== undefined && { gte: filters.minPrice }),
      ...(filters.maxPrice !== undefined && { lte: filters.maxPrice }),
    }
  }

  if (filters.isBestseller) {
    where.isBestseller = true
  }

  if (filters.isNew) {
    where.isNew = true
  }

  if (filters.isLimited) {
    where.isLimited = true
  }

  return where
}