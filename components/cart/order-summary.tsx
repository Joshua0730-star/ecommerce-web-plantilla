"use client"

import Image from "next/image"
import { getSupabaseImageUrl } from "@/lib/image-utils"
import { formatPriceCOP, calculateTax, calculateShipping, calculateTotal } from "@/lib/utils/price"
import type { CartItem } from "@/lib/cart/service"

interface OrderSummaryProps {
  items?: CartItem[]
}

export function OrderSummary({ items = [] }: OrderSummaryProps) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const shipping = calculateShipping(subtotal)
  const tax = calculateTax(subtotal)
  const total = calculateTotal(subtotal, shipping, tax)

  if (items.length === 0) {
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
      
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {items.map((item) => (
          <div key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`} className="flex gap-3">
            <div className="relative w-16 h-16 bg-muted rounded-md overflow-hidden flex-shrink-0">
              <Image
                src={getSupabaseImageUrl(item.image)}
                alt={item.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm line-clamp-1">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {item.selectedColor} / {item.selectedSize} x {item.quantity}
              </p>
              <p className="text-sm font-medium">{formatPriceCOP(item.price * item.quantity)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t pt-3 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatPriceCOP(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Envio</span>
          <span>{shipping === 0 ? <span className="text-green-600">Gratis</span> : formatPriceCOP(shipping)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Impuesto</span>
          <span>{formatPriceCOP(tax)}</span>
        </div>
        <div className="flex justify-between text-lg font-bold border-t pt-2">
          <span>Total</span>
          <span>{formatPriceCOP(total)}</span>
        </div>
      </div>

      {subtotal < 50000 && (
        <p className="text-xs text-muted-foreground">
          Compras mayores a $50.000 tienen envio gratis
        </p>
      )}
    </div>
  )
}