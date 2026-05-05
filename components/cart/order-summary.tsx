"use client"

import Image from "next/image"
import { useCart } from "@/contexts/app-context"
import { getSupabaseImageUrl } from "@/lib/image-utils"
import { formatPriceCOP, calculateTax, calculateShipping, calculateTotal } from "@/lib/utils/price"

export function OrderSummary() {
  const { cart, cartTotal } = useCart()

  const subtotal = cartTotal
  const shipping = calculateShipping(subtotal)
  const tax = calculateTax(subtotal)
  const total = calculateTotal(subtotal, shipping, tax)

  if (cart.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Resumen del pedido</h3>
        <p className="text-sm text-muted-foreground">
          Agrega productos al carrito para ver el resumen
        </p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-lg p-6 space-y-4">
      <h3 className="text-lg font-semibold">Resumen del pedido</h3>
      
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {cart.map((item) => (
          <div key={`${item.id}-${item.selectedColor}-${item.selectedColor}`} className="flex gap-3">
            <div className="relative w-14 h-14 flex-shrink-0 bg-muted rounded-md overflow-hidden">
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
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-muted-foreground text-muted text-xs rounded-full flex items-center justify-center">
                {item.quantity}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium line-clamp-1">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {item.selectedColor} / {item.selectedSize}
              </p>
              <p className="text-sm font-medium">{formatPriceCOP(item.price * item.quantity)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t pt-4 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatPriceCOP(subtotal)}</span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Envío</span>
          <span>{shipping === 0 ? "Gratis" : formatPriceCOP(shipping)}</span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">IVA</span>
          <span>{formatPriceCOP(tax)}</span>
        </div>
      </div>

      <div className="border-t pt-4">
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span>{formatPriceCOP(total)}</span>
        </div>
      </div>

      <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
        <p>Los envíos son gratis en pedidos mayores a $50,000</p>
        <p>Entrega: 24-48 horas en Bogotá</p>
      </div>
    </div>
  )
}