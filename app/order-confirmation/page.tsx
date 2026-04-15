"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { CheckCircle, Package, Truck, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export default function OrderConfirmationPage() {
  const searchParams = useSearchParams()

  const orderNumber = useMemo(() => {
    const fromQuery = searchParams.get("order")
    if (fromQuery) return fromQuery

    if (typeof window !== "undefined") {
      const saved = window.sessionStorage.getItem("orderConfirmation")
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (parsed?.orderNumber) return parsed.orderNumber as string
        } catch {
          // ignore invalid session payload
        }
      }
    }

    return `CB-${Date.now().toString().slice(-6)}`
  }, [searchParams])

  const estimatedDelivery = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toLocaleDateString("es-ES", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto text-center space-y-8">
          {/* Success Icon */}
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>

          {/* Success Message */}
          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight">
              ¡Pedido <span className="font-serif italic text-accent">confirmado</span>!
            </h1>
            <p className="text-lg text-muted-foreground">
              Gracias por tu compra. Hemos recibido tu pedido y lo estamos procesando.
            </p>
          </div>

          {/* Order Details */}
          <Card>
            <CardHeader>
              <CardTitle>Detalles del pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Número de pedido:</span>
                <span className="font-mono font-medium">{orderNumber}</span>
              </div>

              <Separator />

              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Entrega estimada:</span>
                <span className="font-medium">{estimatedDelivery}</span>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6 text-center space-y-3">
                <Mail className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-medium">Confirmación por email</h3>
                <p className="text-sm text-muted-foreground">Te enviaremos un email con los detalles de tu pedido</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-3">
                <Package className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-medium">Preparación</h3>
                <p className="text-sm text-muted-foreground">Empaquetaremos tu pedido con cuidado</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-3">
                <Truck className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-medium">Envío</h3>
                <p className="text-sm text-muted-foreground">Te notificaremos cuando tu pedido esté en camino</p>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg">
              <Link href="/collections">Seguir comprando</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/account/orders">Ver mis pedidos</Link>
            </Button>
          </div>

          {/* Support */}
          <div className="pt-8 border-t border-border">
            <p className="text-sm text-muted-foreground">
              ¿Necesitas ayuda?{" "}
              <Link href="/contact" className="text-accent hover:underline">
                Contáctanos
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
