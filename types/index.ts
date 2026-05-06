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
}

export type { CartItemData } from "@/lib/cart/redis"

export interface ProductBasic {
  id: string
  name: string
  price: number
  originalPrice?: number | null
  stock: number
  image?: string
  images?: { id: string; url: string; alt?: string | null }[]
  colors?: string[] | ProductColor[]
  sizes?: string[] | ProductSize[]
  isNew?: boolean
  isLimited?: boolean
}

