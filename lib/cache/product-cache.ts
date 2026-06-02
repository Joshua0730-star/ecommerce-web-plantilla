import { revalidatePath, revalidateTag } from "next/cache"

export const CACHE_TAGS = {
  PRODUCTS: "products",
  PRODUCT: "product",
  FEATURED_PRODUCTS: "featured-products",
  TRENDING_PRODUCTS: "trending-products",
  FILTERS: "filters",
  CATEGORIES: "categories",
} as const

export function invalidateProductsCache() {
  revalidateTag(CACHE_TAGS.PRODUCTS, "max")
  revalidateTag(CACHE_TAGS.FEATURED_PRODUCTS, "max")
  revalidateTag(CACHE_TAGS.TRENDING_PRODUCTS, "max")
  revalidateTag(CACHE_TAGS.FILTERS, "max")
  revalidateTag(CACHE_TAGS.CATEGORIES, "max")

  revalidatePath("/products")
  revalidatePath("/products/[id]")
  revalidatePath("/")
  revalidatePath("/collections")
}

export function invalidateProductCache(productId: string) {
  revalidateTag(CACHE_TAGS.PRODUCTS, "max")
  revalidateTag(CACHE_TAGS.PRODUCT, "max")
  revalidateTag(CACHE_TAGS.FEATURED_PRODUCTS, "max")
  revalidateTag(CACHE_TAGS.TRENDING_PRODUCTS, "max")

  revalidatePath(`/products/${productId}`)
  revalidatePath("/products")
  revalidatePath("/")
  revalidatePath("/collections")
}

export function invalidateAllProductCache() {
  invalidateProductsCache()
}