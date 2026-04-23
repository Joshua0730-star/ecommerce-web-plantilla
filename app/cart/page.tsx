import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CartList } from "@/components/cart/cart-list"
import { CheckoutButton } from "@/components/cart/checkout-button"
import { getCartItems, getCartSessionId } from "@/app/actions/cart"
import { formatPriceCOP, calculateTax, calculateShipping, calculateTotal } from "@/lib/utils/price"

export default async function CartPage() {
  const items = await getCartItems()
  const sessionId = await getCartSessionId()

  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0)
  const shipping = calculateShipping(subtotal)
  const tax = calculateTax(subtotal)
  const total = calculateTotal(subtotal, shipping, tax)

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-accent">
            Inicio
          </Link>
          <span>/</span>
          <span className="text-foreground">Carrito de compras</span>
        </nav>

        <Button variant="ghost" asChild className="mb-6">
          <Link href="/collections">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Continuar comprando
          </Link>
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Carrito de <span className="font-serif italic text-accent">compras</span>
          </h1>
          <p className="text-muted-foreground mt-2">
            {items.length} {items.length === 1 ? "producto" : "productos"} en tu carrito
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <CartList initialItems={items} sessionId={sessionId} />
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                <h3 className="text-lg font-semibold">Resumen del pedido</h3>

                <div className="space-y-3">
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

                <CheckoutButton disabled={items.length === 0} cartItemsCount={items.length} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}