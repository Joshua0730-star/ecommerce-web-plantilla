"use client"

import { useEffect, useState } from "react"
import { ShoppingBag } from "lucide-react"
import { CartItemComponent } from "@/components/cart/cart-item"
import { toastSuccess, toastError } from "@/components/notifications/toast"
import type { CartItem } from "@/lib/cart/service"

interface CartListProps {
  initialItems: CartItem[]
  sessionId: string
}

export function CartList({ initialItems, sessionId }: CartListProps) {
  const [items, setItems] = useState<CartItem[]>(initialItems)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setItems(initialItems)
  }, [initialItems])

  const handleUpdateQuantity = async (itemId: string, quantity: number) => {
    const [productId, color, size] = itemId.split("-")
    setIsLoading(true)
    try {
      const { updateItemQuantity } = await import("@/app/actions/cart")
      const updated = await updateItemQuantity(productId, color, size, quantity)
      setItems(updated)
      window.dispatchEvent(new Event("cart-updated"))
    } catch (error) {
      console.error("Error updating quantity:", error)
      toastError("Error", "No se pudo actualizar la cantidad")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemoveItem = async (id: string, color: string, size: string) => {
    setIsLoading(true)
    try {
      const { removeFromCart } = await import("@/app/actions/cart")
      const updated = await removeFromCart(id, color, size)
      setItems(updated)
      toastSuccess("Producto eliminado", "El producto se eliminó del carrito")
      window.dispatchEvent(new Event("cart-updated"))
    } catch (error) {
      console.error("Error removing item:", error)
      toastError("Error", "No se pudo eliminar el producto")
    } finally {
      setIsLoading(false)
    }
  }

  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0)
  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const discount = 0
  const total = subtotal + shipping + tax - discount

  if (items.length === 0) {
    return (
      <div className="text-center space-y-6 py-20">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto">
          <ShoppingBag className="h-12 w-12 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-2">Tu carrito está vacío</h2>
          <p className="text-muted-foreground">
            Agrega algunos productos increíbles a tu carrito y regresa aquí para finalizar tu compra.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <CartItemComponent
          key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
          item={{
            id: `${item.productId}-${item.selectedColor}-${item.selectedSize}`,
            productId: item.productId,
            name: item.name,
            price: item.price,
            originalPrice: item.originalPrice,
            image: item.image,
            color: item.selectedColor,
            size: item.selectedSize,
            quantity: item.quantity,
            stock: item.stock,
          }}
          onUpdateQuantity={handleUpdateQuantity}
          onRemove={() => handleRemoveItem(item.productId, item.selectedColor, item.selectedSize)}
          onMoveToWishlist={() => {}}
        />
      ))}
    </div>
  )
}