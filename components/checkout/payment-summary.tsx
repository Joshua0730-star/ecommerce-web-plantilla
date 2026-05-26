import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { CartItem } from "@/lib/cart/service"

interface PaymentSummaryProps {
  items: CartItem[]
}

function formatCOP(amount: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function PaymentSummary({ items }: PaymentSummaryProps) {
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0)
  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const total = subtotal + shipping + tax

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen del pedido</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
              className="flex items-center gap-3"
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                <img
                  src={item.image || "/placeholder.svg"}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium line-clamp-2">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.selectedColor} • {item.selectedSize} • Cantidad: {item.quantity}
                </p>
              </div>
              <div className="text-sm font-medium">{formatCOP(item.price * item.quantity)}</div>
            </div>
          ))}
        </div>

        <Separator />

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatCOP(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Envío</span>
            <span>
              {shipping === 0 ? (
                <span className="text-green-600 font-medium">Gratis</span>
              ) : (
                formatCOP(shipping)
              )}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">IVA (19%)</span>
            <span>{formatCOP(tax)}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{formatCOP(total)}</span>
          </div>
        </div>

        {shipping === 0 && (
          <p className="text-xs text-green-600 text-center">
            ¡Envío gratis en compras mayores a $50.000!
          </p>
        )}
      </CardContent>
    </Card>
  )
}
