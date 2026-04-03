"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Lock } from "lucide-react"
import { CheckoutForm } from "@/components/checkout/checkout-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/contexts/app-context"
import { useRouter } from "next/navigation"

export default function CheckoutPage() {
  const [isLoading, setIsLoading] = useState(false)
  const { cart, cartTotal, clearCart } = useCart()
  const router = useRouter()

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const subtotal = cartTotal
  const shipping = subtotal >= 50000 ? 0 : 8000
  const tax = Math.round(subtotal * 0.19)
  const total = subtotal + shipping + tax

  const handleSubmit = async (formData: any) => {
    setIsLoading(true)

    try {
      console.log("Processing checkout:", {
        ...formData,
        items: cart,
        totals: { subtotal, shipping, tax, total },
      })

      // Simular validación de datos
      await new Promise((resolve) => setTimeout(resolve, 1500))

      // Guardar datos del pedido en sessionStorage para la página de pago
      sessionStorage.setItem(
        "orderData",
        JSON.stringify({
          formData,
          items: cart,
          totals: { subtotal, shipping, tax, total },
        }),
      )

      // Redirigir a página de pago
      router.push("/payment")
    } catch (error) {
      console.error("Error processing checkout:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-20">
          <div className="text-center space-y-6">
            <h1 className="text-2xl font-bold mb-2">No hay productos para procesar</h1>
            <p className="text-muted-foreground">
              Tu carrito está vacío. Agrega algunos productos antes de proceder al checkout.
            </p>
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
          <Link href="/cart" className="hover:text-accent">
            Carrito
          </Link>
          <span>/</span>
          <span className="text-foreground">Checkout</span>
        </nav>

        {/* Back Button */}
        <Button variant="ghost" asChild className="mb-6">
          <Link href="/cart">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al carrito
          </Link>
        </Button>

        {/* Page Title */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Lock className="h-5 w-5 text-accent" />
            <span className="text-sm text-muted-foreground">Checkout seguro</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Finalizar <span className="font-serif italic text-accent">compra</span>
          </h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <CheckoutForm onSubmit={handleSubmit} isLoading={isLoading} />
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <Card>
                <CardHeader>
                  <CardTitle>Resumen del pedido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Order Items */}
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={`${item.id}-${item.selectedColor}-${item.selectedSize}`}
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
                        <div className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</div>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Totals */}
                  <div className="space-y-2">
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
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
