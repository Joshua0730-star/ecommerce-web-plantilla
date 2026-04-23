import Image from "next/image"
import { cn } from "@/lib/utils"
import { formatPriceCOP } from "@/lib/utils/price"

interface ProductImageDisplayProps {
  src: string
  alt: string
  className?: string
  sizes?: string
}

export function ProductImageDisplay({ src, alt, className, sizes }: ProductImageDisplayProps) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <Image
        src={src || "/placeholder.svg"}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover"
      />
    </div>
  )
}

interface ProductPriceDisplayProps {
  price: number
  originalPrice?: number
  showDiscount?: boolean
  size?: "sm" | "md" | "lg"
}

export function ProductPriceDisplay({ price, originalPrice, showDiscount = true, size = "md" }: ProductPriceDisplayProps) {
  const discount = originalPrice ? calculateDiscountPercentage(originalPrice, price) : 0
  
  const sizeClasses = {
    sm: "text-sm",
    md: "text-lg",
    lg: "text-3xl font-bold",
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className={cn("font-bold", sizeClasses[size])}>
        {formatPriceCOP(price)}
      </span>
      {showDiscount && originalPrice && originalPrice > price && (
        <>
          <span className="text-sm text-muted-foreground line-through">
            {formatPriceCOP(originalPrice)}
          </span>
          <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded">
            -{discount}%
          </span>
        </>
      )}
    </div>
  )
}

import { calculateDiscountPercentage } from "@/lib/utils/price"

interface StockIndicatorProps {
  stock: number
}

export function StockIndicator({ stock }: StockIndicatorProps) {
  if (stock <= 0) {
    return (
      <span className="text-sm text-red-600 font-medium flex items-center gap-1">
        <span className="w-2 h-2 bg-red-500 rounded-full" />
        Agotado
      </span>
    )
  }

  return (
    <span className="text-sm text-green-600 font-medium flex items-center gap-1">
      <span className="w-2 h-2 bg-green-500 rounded-full" />
      {stock} disponibles
    </span>
  )
}