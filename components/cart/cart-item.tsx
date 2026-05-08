"use client"

import { useState } from "react"
import Image from "next/image"
import { Minus, Plus, X, Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { formatPriceCOP, calculateDiscountPercentage } from "@/lib/utils/price"
import { getSupabaseImageUrl } from "@/lib/image-utils"
import type { CartItemData } from "@/lib/cart/redis"
import { removeFromCart as removeFromCartService } from "@/app/actions/cart"
import { useWishlist } from "@/contexts/app-context"
import { cn } from "@/lib/utils"

interface CartItemProps {
  item: CartItemData
  onUpdateQuantity: (id: string, quantity: number) => void
  onRemove: (id: string) => void
}

export function CartItemComponent({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const discount = item.originalPrice ? calculateDiscountPercentage(item.originalPrice, item.price) : 0
  const { isInWishlist, toggleWishlist } = useWishlist()
  const wishlisted = isInWishlist(item.productId)

  const handleRemoveClick = () => {
    setShowConfirmDialog(true)
  }

  const handleConfirmRemove = async () => {
    try {
      await removeFromCartService(item.productId, item.selectedColor, item.selectedSize)
    } catch (error) {
      console.error("Error removing from Redis:", error)
    }
    onRemove(item.productId)
    setShowConfirmDialog(false)
  }

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: item.productId,
      name: item.name,
      price: item.price,
      originalPrice: item.originalPrice,
      image: item.image,
      rating: 0,
      reviews: 0,
      description: "",
      category: "",
      features: [],
      images: [],
      colors: [],
      sizes: [],
    })
  }

  return (
    <>
      <article className="flex gap-4 p-4 border border-border rounded-lg bg-card">
      <div className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-muted relative">
        <Image
          src={getSupabaseImageUrl(item.image)}
          alt={item.name}
          fill
          sizes="96px"
          quality={75}
          className="object-cover"
        />
      </div>

      <div className="flex-1 space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-medium text-foreground line-clamp-2">{item.name}</h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
              <span>Color: {item.selectedColor}</span>
              <span>•</span>
              <span>Talla: {item.selectedSize}</span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemoveClick}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
            aria-label="Remove item"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-foreground">{formatPriceCOP(item.price)}</span>
          {item.originalPrice && item.originalPrice > item.price && (
            <>
              <span className="text-sm text-muted-foreground line-through">
                {formatPriceCOP(item.originalPrice)}
              </span>
              <Badge variant="secondary" className="text-xs">
                -{discount}%
              </Badge>
            </>
          )}
        </div>

        <div className="flex items-center justify-between">
          <QuantityControls
            quantity={item.quantity}
            maxQuantity={item.stock}
            onDecrease={() => onUpdateQuantity(item.productId, item.quantity - 1)}
            onIncrease={() => onUpdateQuantity(item.productId, item.quantity + 1)}
          />
          
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleToggleWishlist}
            className={cn(
              "transition-colors",
              wishlisted
                ? "text-red-500 hover:text-red-600"
                : "text-muted-foreground hover:text-accent"
            )}
          >
            <Heart className={cn("h-4 w-4 mr-1", wishlisted && "fill-current")} />
            {wishlisted ? "En favoritos" : "Favoritos"}
          </Button>
        </div>

<div className="text-right">
          <span className="text-sm text-muted-foreground">Subtotal: </span>
          <span className="font-bold">{formatPriceCOP(item.price * item.quantity)}</span>
        </div>
      </div>
    </article>

    <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar producto</AlertDialogTitle>
          <AlertDialogDescription>
            Quieres eliminar "{item.name}" del carrito? Esta accion no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmRemove} className="bg-destructive hover:bg-destructive/90">
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  )
}

interface QuantityControlsProps {
  quantity: number
  maxQuantity: number
  onDecrease: () => void
  onIncrease: () => void
}

function QuantityControls({ quantity, maxQuantity, onDecrease, onIncrease }: QuantityControlsProps) {
  const canDecrease = quantity > 1
  const canIncrease = quantity < maxQuantity

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center border border-border rounded-lg" role="group" aria-label="Quantity selector">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDecrease}
          disabled={!canDecrease}
          className="h-8 w-8 p-0"
          aria-label="Decrease quantity"
        >
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-8 text-center text-sm font-medium" aria-live="polite">{quantity}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onIncrease}
          disabled={!canIncrease}
          className="h-8 w-8 p-0"
          aria-label="Increase quantity"
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
      <span className="text-xs text-muted-foreground">Stock: {maxQuantity}</span>
    </div>
  )
}