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

export interface ProductBasic {
  id: string
  name: string
  price: number
  originalPrice?: number
  stock: number
  image?: string
  images?: ProductImage[]
  colors?: ProductColor[]
  sizes?: ProductSize[]
  isNew?: boolean
  isLimited?: boolean
}

export interface CartItemData {
  id?: string
  productId: string
  name: string
  price: number
  originalPrice?: number
  image: string
  selectedColor: string
  selectedSize: string
  quantity: number
  stock: number
  color?: string
  size?: string
}