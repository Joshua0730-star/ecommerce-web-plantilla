export interface ProductColor {
  id: string
  name: string
  value: string
  available: boolean
}

export interface ProductSize {
  id: string
  name: string
  available: boolean
}

export interface ProductImage {
  id: string
  url: string
  alt: string
  isMain?: boolean
}

export type { CartItemData } from "@/lib/cart/redis"

export interface ProductBasic {
  id: string
  slug?: string
  name: string
  price: number
  originalPrice?: number | null
  stock: number
  image?: string
  images?: { id: string; url: string; alt?: string | null; isMain?: boolean }[]
  colors?: string[] | ProductColor[]
  sizes?: string[] | ProductSize[]
  category?: string | null
  isNew?: boolean
  isLimited?: boolean
  isBestseller?: boolean
}

