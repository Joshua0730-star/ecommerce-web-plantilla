"use client"

import type React from "react"

import { Truck, Shield, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"

interface CartSummaryProps {
  subtotal: number
  shipping: number
  tax: number
  discount: number
  total: number
  onApplyCoupon: (code: string) => void
  onCheckout: () => void
  isLoading?: boolean
}

export function CartSummary({
  subtotal,
  shipping,
  tax,
  discount,
  total,
  onApplyCoupon,
  onCheckout,
  isLoading = false,
}: CartSummaryProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const handleCouponSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const code = formData.get("coupon") as string
    if (code.trim()) {
      onApplyCoupon(code.trim())
    }
  }

  return (
    <div className="space-y-6">
      {/* Order Summary */}
      <div className="bg-card border border-border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Resumen del pedido</h3>

        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Envío</span>
            <span>{shipping === 0 ? "Gratis" : formatPrice(shipping)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">IVA</span>
            <span>{formatPrice(tax)}</span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Descuento</span>
              <span>-{formatPrice(discount)}</span>
            </div>
          )}

          <Separator />

          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>

        {/* Coupon Code */}
        <form onSubmit={handleCouponSubmit} className="space-y-3">
          <div className="flex gap-2">
            <Input name="coupon" placeholder="Código de descuento" className="flex-1" />
            <Button type="submit" variant="outline">
              Aplicar
            </Button>
          </div>
        </form>

        {/* Checkout Button */}
        <Button size="lg" className="w-full" onClick={onCheckout} disabled={isLoading}>
          {isLoading ? "Procesando..." : "Proceder al pago"}
        </Button>

        {/* Benefits */}
        <div className="space-y-3 pt-4 border-t border-border">
          <div className="flex items-center gap-3 text-sm">
            <Truck className="h-4 w-4 text-accent" />
            <span className="text-muted-foreground">Envío gratis en compras +$50.000</span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <Shield className="h-4 w-4 text-accent" />
            <span className="text-muted-foreground">Compra 100% segura</span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <RotateCcw className="h-4 w-4 text-accent" />
            <span className="text-muted-foreground">15 días para devoluciones</span>
          </div>
        </div>
      </div>

      {/* Payment Methods */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h4 className="font-medium mb-3">Métodos de pago aceptados</h4>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-8 h-5 bg-muted rounded border flex items-center justify-center text-xs font-bold">
              VISA
            </div>
            <span>Visa</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-8 h-5 bg-muted rounded border flex items-center justify-center text-xs font-bold">MC</div>
            <span>Mastercard</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-8 h-5 bg-muted rounded border flex items-center justify-center text-xs font-bold">
              PSE
            </div>
            <span>PSE</span>
          </div>
        </div>
      </div>
    </div>
  )
}
