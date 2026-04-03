"use client"

import { useState } from "react"
import { Minus, Plus, X, Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface CartItem {
  id: string
  productId: string
  name: string
  price: number
  originalPrice?: number
  image: string
  color: string
  size: string
  quantity: number
  stock: number
}

interface CartItemProps {
  item: CartItem
  onUpdateQuantity: (id: string, quantity: number) => void
  onRemove: (id: string) => void
  onMoveToWishlist: (id: string) => void
}

export function CartItemComponent({ item, onUpdateQuantity, onRemove, onMoveToWishlist }: CartItemProps) {
  const [isUpdating, setIsUpdating] = useState(false)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const handleQuantityChange = async (newQuantity: number) => {
    if (newQuantity < 1 || newQuantity > item.stock) return

    setIsUpdating(true)
    try {
      await onUpdateQuantity(item.id, newQuantity)
    } finally {
      setIsUpdating(false)
    }
  }

  const getDiscountPercentage = () => {
    if (!item.originalPrice) return 0
    return Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
  }

  return (
    <div className="flex gap-4 p-4 border border-border rounded-lg bg-card">
      {/* Product Image */}
      <div className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-muted">
        <img src={item.image || "/placeholder.svg"} alt={item.name} className="w-full h-full object-cover" />
      </div>

      {/* Product Details */}
      <div className="flex-1 space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-medium text-foreground line-clamp-2">{item.name}</h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
              <span>Color: {item.color}</span>
              <span>•</span>
              <span>Talla: {item.size}</span>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove(item.id)}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="font-bold text-foreground">{formatPrice(item.price)}</span>
          {item.originalPrice && (
            <>
              <span className="text-sm text-muted-foreground line-through">{formatPrice(item.originalPrice)}</span>
              <Badge variant="secondary" className="text-xs">
                -{getDiscountPercentage()}%
              </Badge>
            </>
          )}
        </div>

        {/* Quantity and Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-border rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleQuantityChange(item.quantity - 1)}
                disabled={item.quantity <= 1 || isUpdating}
                className="h-8 w-8 p-0"
              >
                <Minus className="h-3 w-3" />
              </Button>
              <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleQuantityChange(item.quantity + 1)}
                disabled={item.quantity >= item.stock || isUpdating}
                className="h-8 w-8 p-0"
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
            <span className="text-xs text-muted-foreground">Stock: {item.stock}</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onMoveToWishlist(item.id)}
            className="text-muted-foreground hover:text-accent"
          >
            <Heart className="h-4 w-4 mr-1" />
            Favoritos
          </Button>
        </div>

        {/* Subtotal */}
        <div className="text-right">
          <span className="text-sm text-muted-foreground">Subtotal: </span>
          <span className="font-bold">{formatPrice(item.price * item.quantity)}</span>
        </div>
      </div>
    </div>
  )
}
