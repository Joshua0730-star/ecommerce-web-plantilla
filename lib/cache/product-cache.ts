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
  revalidateTag(CACHE_TAGS.PRODUCTS)
  revalidateTag(CACHE_TAGS.FEATURED_PRODUCTS)
  revalidateTag(CACHE_TAGS.TRENDING_PRODUCTS)
  revalidateTag(CACHE_TAGS.FILTERS)
  revalidateTag(CACHE_TAGS.CATEGORIES)
  
  revalidatePath("/products")
  revalidatePath("/products/[id]")
  revalidatePath("/")
  revalidatePath("/collections")
}

export function invalidateProductCache(productId: string) {
  revalidateTag(CACHE_TAGS.PRODUCTS)
  revalidateTag(CACHE_TAGS.PRODUCT)
  revalidateTag(CACHE_TAGS.FEATURED_PRODUCTS)
  revalidateTag(CACHE_TAGS.TRENDING_PRODUCTS)
  
  revalidatePath(`/products/${productId}`)
  revalidatePath("/products")
  revalidatePath("/")
  revalidatePath("/collections")
}

export function invalidateAllProductCache() {
  invalidateProductsCache()
}