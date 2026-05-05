"use client"

import { cn } from "@/lib/utils"

import { useState } from "react"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Eye, Star, ShoppingCart } from "lucide-react"
import { WishlistButton } from "@/components/wishlist/wishlist-button"
import Image from "next/image"
import { getSupabaseImageUrl } from "@/lib/image-utils"

interface QuickViewModalProps {
  product: {
    id: string
    name: string
    price: number
    originalPrice?: number
    rating: number
    reviews: number
    images: string[]
    colors: string[]
    sizes: string[]
    description: string
  }
}

export function QuickViewModal({ product }: QuickViewModalProps) {
  const [selectedColor, setSelectedColor] = useState(product.colors[0])
  const [selectedSize, setSelectedSize] = useState(product.sizes[0])
  const [selectedImage, setSelectedImage] = useState(0)

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white/90 backdrop-blur-sm hover:bg-white"
        >
          <Eye size={16} />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          {/* Product Images */}
          <div className="space-y-4">
            <div className="aspect-square relative overflow-hidden rounded-lg bg-neutral-100">
              <Image
                src={getSupabaseImageUrl(product.images[selectedImage])}
                alt={product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                quality={85}
                className="object-cover"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={cn(
                    "flex-shrink-0 w-16 h-16 rounded-md overflow-hidden border-2 transition-colors",
                    selectedImage === index ? "border-neutral-900" : "border-neutral-200",
                  )}
                >
                  <Image
                    src={image || "/placeholder.svg"}
                    alt={`${product.name} ${index + 1}`}
                    width={64}
                    height={64}
                    className="object-cover w-full h-full"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-2">{product.name}</h2>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center gap-1">
                  <Star size={16} className="fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium">{product.rating}</span>
                </div>
                <span className="text-sm text-neutral-600">({product.reviews} reseñas)</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-bold text-neutral-900">${product.price}</span>
                {product.originalPrice && (
                  <span className="text-lg text-neutral-500 line-through">${product.originalPrice}</span>
                )}
              </div>
            </div>

            <p className="text-neutral-600 leading-relaxed">{product.description}</p>

            {/* Color Selection */}
            <div>
              <h3 className="font-semibold mb-3">Color</h3>
              <div className="flex gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={cn(
                      "w-8 h-8 rounded-full border-2 transition-all",
                      selectedColor === color ? "border-neutral-900 scale-110" : "border-neutral-300",
                    )}
                    style={{ backgroundColor: color.toLowerCase() }}
                  />
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div>
              <h3 className="font-semibold mb-3">Talla</h3>
              <div className="flex gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={cn(
                      "px-4 py-2 border rounded-md transition-colors font-medium",
                      selectedSize === size
                        ? "border-neutral-900 bg-neutral-900 text-white"
                        : "border-neutral-300 hover:border-neutral-400",
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button className="flex-1 bg-neutral-900 hover:bg-neutral-800">
                <ShoppingCart size={20} className="mr-2" />
                Agregar al Carrito
              </Button>
              <WishlistButton productId={product.id} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
