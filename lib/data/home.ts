import { prisma } from "@/lib/prisma"
import { invalidateProductsCache } from "@/lib/cache/product-cache"
import { getMainImageUrl } from "@/lib/utils/image"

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
      variants: {
        where: { isActive: true },
        include: {
          inventory: { select: { quantity: true, reserved: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      },
      images: {
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
        take: 1,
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
    const colors = [...new Set(p.variants.filter(v => v.color).map(v => v.color!))]
    const sizes = [...new Set(p.variants.filter(v => v.size).map(v => v.size!))]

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
        alt: v.color || null,
        sortOrder: img.sortOrder,
      }))
    )

    const allImages = productImages.length > 0 ? productImages : variantImages

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
      category: p.category,
      colors,
      sizes,
      isNew: p.isNew,
      isLimited: p.isLimited,
      isBestseller: p.isBestseller,
      stock: totalStock,
      image: getMainImageUrl(allImages) || null,
      images: allImages,
    }
  })
}

export const getTrendingProducts = async (limit: number = 4): Promise<HomePageProduct[]> => {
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
          images: { orderBy: { sortOrder: "asc" } },
        },
      },
      images: {
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
        take: 1,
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
    const colors = [...new Set(p.variants.filter(v => v.color).map(v => v.color!))]
    const sizes = [...new Set(p.variants.filter(v => v.size).map(v => v.size!))]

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
        alt: v.color || null,
        sortOrder: img.sortOrder,
      }))
    )

    const allImages = productImages.length > 0 ? productImages : variantImages

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
      category: p.category,
      colors,
      sizes,
      isNew: p.isNew,
      isLimited: p.isLimited,
      isBestseller: p.isBestseller,
      stock: totalStock,
      image: getMainImageUrl(allImages) || null,
      images: allImages,
    }
  })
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
      variants: {
        include: {
          images: { orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }], take: 1 },
        },
      },
      images: {
        orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
        take: 1,
      },
    },
  })

  const categoryImages: Record<string, string> = {}
  for (const product of products) {
    const key = product.category?.toLowerCase()
    if (key && !categoryImages[key]) {
      const productImage = getMainImageUrl(product.images)
      if (productImage) {
        categoryImages[key] = productImage
      } else {
        const variantImage = getMainImageUrl(product.variants.flatMap(v => v.images))
        if (variantImage) {
          categoryImages[key] = variantImage
        }
      }
    }
  }

  const categoryDescriptions: Record<string, string> = {
    "Snapback": "Gorras ajustables con visera plana y estilo urbano icónico",
    "Dad Hat": "Gorras casuales con visera curva y ajuste cómodo para el día a día",
    "Trucker": "Gorras de malla transpirable con diseño vintage americano",
    "Fitted": "Gorras de ajuste fijo sin correa, cómodas y sleek",
    "Bucket Hat": "Sombreros de ala ancha perfectos para protección solar",
    "Beanie": "Gorros de punto knitted para clima frío y estilo",
    "5 Panel": "Gorras clásicas de  paneles con diseño limpio",
    "Camp": "Gorras estilo militar con diseño urbano moderno",
  }

  return categories
    .filter((c): c is typeof c & { category: string } => Boolean(c.category))
    .map((c) => ({
      name: c.category,
      slug: c.category.toLowerCase().replace(/\s+/g, "-"),
      count: c._count,
      image: categoryImages[c.category.toLowerCase()] || null,
      description: categoryDescriptions[c.category] || `${c.category} para cualquier ocasión`,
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