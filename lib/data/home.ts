import { prisma } from "@/lib/prisma"

export type HomePageProduct = {
  id: string
  name: string
  slug: string
  price: number
  originalPrice: number | null
  category: string | null
  colors: string[]
  sizes: string[]
  isNew: boolean
  isLimited: boolean
  isBestseller: boolean
  stock: number
  image: string | null
  images: { id: string; url: string; alt: string | null; sortOrder: number }[]
}

export type CategoryData = {
  name: string
  slug: string
  count: number
  image: string | null
}

export const getFeaturedProducts = async (limit: number = 4): Promise<HomePageProduct[]> => {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isNew: true,
    },
    include: {
      inventory: {
        select: { quantity: true, reserved: true },
      },
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  })

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
    category: p.category,
    colors: p.colors,
    sizes: p.sizes,
    isNew: p.isNew,
    isLimited: p.isLimited,
    isBestseller: p.isBestseller,
    stock: (p.inventory?.quantity || 0) - (p.inventory?.reserved || 0),
    image: p.images[0]?.url || null,
    images: p.images,
  }))
}

export const getTrendingProducts = async (limit: number = 4): Promise<HomePageProduct[]> => {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isBestseller: true,
    },
    include: {
      inventory: {
        select: { quantity: true, reserved: true },
      },
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  })

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(p.price),
    originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
    category: p.category,
    colors: p.colors,
    sizes: p.sizes,
    isNew: p.isNew,
    isLimited: p.isLimited,
    isBestseller: p.isBestseller,
    stock: (p.inventory?.quantity || 0) - (p.inventory?.reserved || 0),
    image: p.images[0]?.url || null,
    images: p.images,
  }))
}

export const getCategories = async (): Promise<CategoryData[]> => {
  const categories = await prisma.product.groupBy({
    by: ["category"],
    where: { isActive: true },
    _count: true,
  })

  if (categories.length === 0) return []

  const categoryNames = categories
    .filter((c) => c.category)
    .map((c) => c.category as string)

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      category: { in: categoryNames },
    },
    include: {
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
  })

  const categoryImages: Record<string, string> = {}
  for (const product of products) {
    const key = product.category?.toLowerCase()
    if (key && !categoryImages[key]) {
      categoryImages[key] = product.images[0]?.url || ""
    }
  }

  return categories
    .filter((c) => c.category)
    .map((c) => ({
      name: c.category as string,
      slug: c.category.toLowerCase().replace(/\s+/g, "-"),
      count: c._count,
      image: categoryImages[c.category.toLowerCase()] || null,
    }))
    .slice(0, 6)
}

export async function getHomePageData() {
  const [featured, trending, categories] = await Promise.all([
    getFeaturedProducts(4),
    getTrendingProducts(4),
    getCategories(),
  ])

  return { featured, trending, categories }
}