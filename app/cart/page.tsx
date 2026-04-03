"use client"

import Link from "next/link"
import { ArrowLeft, ShoppingBag } from "lucide-react"
import { CartItemComponent } from "@/components/cart/cart-item"
import { CartSummary } from "@/components/cart/cart-summary"
import { Button } from "@/components/ui/button"
import { useCart } from "@/contexts/app-context"

export default function CartPage() {
  const { cart, cartTotal, removeFromCart, updateQuantity, clearCart } = useCart()

  const handleUpdateQuantity = (itemId: string, quantity: number) => {
    updateQuantity(itemId, quantity)
  }

  const handleRemoveItem = (id: string, color: string, size: string) => {
    removeFromCart(id, color, size)
  }

  const moveToWishlist = (id: string) => {
    // TODO: Implementar lógica para mover a favoritos
    console.log("Moving to wishlist:", id)
  }

  const applyCoupon = (code: string) => {
    // TODO: Implementar lógica para aplicar cupón
    console.log("Applying coupon:", code)
  }

  const subtotal = cartTotal
  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const discount = 0
  const total = subtotal + shipping + tax - discount

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-20">
          <div className="text-center space-y-6">
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto">
              <ShoppingBag className="h-12 w-12 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold mb-2">Tu carrito está vacío</h1>
              <p className="text-muted-foreground">
                Agrega algunos productos increíbles a tu carrito y regresa aquí para finalizar tu compra.
              </p>
            </div>
            <Button asChild size="lg">
              <Link href="/collections">Explorar productos</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-accent">
            Inicio
          </Link>
          <span>/</span>
          <span className="text-foreground">Carrito de compras</span>
        </nav>

        {/* Back Button */}
        <Button variant="ghost" asChild className="mb-6">
          <Link href="/collections">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Continuar comprando
          </Link>
        </Button>

        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Carrito de <span className="font-serif italic text-accent">compras</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            {cart.length} {cart.length === 1 ? "producto" : "productos"} en tu carrito
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <CartItemComponent
                key={`${item.id}-${item.selectedColor}-${item.selectedSize}`}
                item={{
                  id: `${item.id}-${item.selectedColor}-${item.selectedSize}`,
                  productId: item.id,
                  name: item.name,
                  price: item.price,
                  originalPrice: item.originalPrice,
                  image: item.image,
                  color: item.selectedColor,
                  size: item.selectedSize,
                  quantity: item.quantity,
                  stock: 10, // TODO: Obtener stock real
                }}
                onUpdateQuantity={handleUpdateQuantity}
                onRemove={() => handleRemoveItem(item.id, item.selectedColor, item.selectedSize)}
                onMoveToWishlist={moveToWishlist}
              />
            ))}
          </div>

          {/* Cart Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <CartSummary
                subtotal={subtotal}
                shipping={shipping}
                tax={tax}
                discount={discount}
                total={total}
                onApplyCoupon={applyCoupon}
                onCheckout={() => (window.location.href = "/checkout")}
                isLoading={false}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
