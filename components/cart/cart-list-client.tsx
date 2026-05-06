"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, Trash2, Minus, Plus, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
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
import { useCart } from "@/contexts/app-context"
import { getSupabaseImageUrl } from "@/lib/image-utils"
import { removeFromCart as removeFromCartService, updateItemQuantity as updateItemQuantityService } from "@/app/actions/cart"

function CartItemCard({ item, onRemove, onUpdateQuantity }: {
  item: any
  onRemove: () => void
  onUpdateQuantity: (quantity: number) => void
}) {
  const [isUpdating, setIsUpdating] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const handleRemove = () => {
    setShowConfirmDialog(true)
  }

  const handleConfirmRemove = async () => {
    try {
      await removeFromCartService(item.productId, item.selectedColor, item.selectedSize)
    } catch (error) {
      console.error("Error removing from Redis:", error)
    }
    onRemove()
    setShowConfirmDialog(false)
  }

  const handleUpdateQuantity = async (newQuantity: number) => {
    if (isUpdating) return
    setIsUpdating(true)
    try {
      await updateItemQuantityService(item.productId, item.selectedColor, item.selectedSize, newQuantity)
    } catch (error) {
      console.error("Error updating Redis:", error)
    }
    onUpdateQuantity(newQuantity)
    setIsUpdating(false)
  }

  return (
    <>
      <div className="flex gap-4 p-4 bg-card rounded-lg border">
      <div className="relative w-20 h-20 flex-shrink-0 bg-muted rounded-md overflow-hidden">
        {item.image ? (
          <Image
            src={getSupabaseImageUrl(item.image)}
            alt={item.name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
            Sin img
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <Link href={`/products/${item.productId}`} className="font-medium hover:text-accent line-clamp-1">
          {item.name}
        </Link>
        <p className="text-sm text-muted-foreground">
          {item.selectedColor} / {item.selectedSize}
        </p>
        <p className="font-bold mt-1">{formatPrice(item.price)}</p>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center border rounded-md">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => handleUpdateQuantity(Math.max(1, item.quantity - 1))}
            disabled={item.quantity <= 1 || isUpdating}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-8 text-center">{item.quantity}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => handleUpdateQuantity(item.quantity + 1)}
            disabled={isUpdating}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <Button variant="ghost" size="sm" onClick={handleRemove} className="text-red-500 hover:text-red-600 hover:bg-red-50">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>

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
          <AlertDialogAction onClick={handleConfirmRemove} className="bg-red-500 hover:bg-red-600">
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  )
}

export function CartListClient() {
  const { cart, removeFromCart, updateQuantity, cartTotal, cartItemsCount } = useCart()

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  if (cart.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="h-12 w-12 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Tu carrito está vacío</h2>
        <p className="text-muted-foreground mb-6">
          Agrega productos para continuar comprando
        </p>
        <Button asChild>
          <Link href="/collections">Ver productos</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {cart.map((item) => (
        <CartItemCard
          key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
          item={item}
          onRemove={() => removeFromCart(item.productId, item.selectedColor, item.selectedSize)}
          onUpdateQuantity={(qty) => updateQuantity(item.productId, qty)}
        />
      ))}

      <div className="border-t pt-4 mt-6">
        <div className="flex justify-between items-center text-xl font-bold">
          <span>Total:</span>
          <span>{formatPrice(cartTotal)}</span>
        </div>
      </div>

      <Button asChild className="w-full" size="lg">
        <Link href="/checkout">Proceder al pago</Link>
      </Button>
    </div>
  )
}