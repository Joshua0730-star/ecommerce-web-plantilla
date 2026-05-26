import Link from "next/link"
import { Home, Truck, RefreshCw, Clock, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata = {
  title: "Envíos y Devoluciones | ShopyJay",
  description: "Información sobre tiempos de envío, cobertura y políticas de devolución de ShopyJay.",
}

export default function ShippingPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/"><Home className="h-4 w-4" /></Link>
          </Button>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">Envíos y Devoluciones</span>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Envíos y <span className="font-serif italic text-accent">Devoluciones</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Todo lo que necesitas saber sobre el proceso de entrega y devolución en ShopyJay.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <Truck className="h-6 w-6 text-accent" />
              <CardTitle>Tiempos de envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p><strong className="text-foreground">Bogotá y alrededores:</strong> 1 a 2 días hábiles.</p>
              <p><strong className="text-foreground">Ciudades principales:</strong> 2 a 4 días hábiles.</p>
              <p><strong className="text-foreground">Resto del país:</strong> 3 a 6 días hábiles.</p>
              <p>Todos los pedidos se procesan en menos de 24h hábiles tras la confirmación de pago.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <MapPin className="h-6 w-6 text-accent" />
              <CardTitle>Cobertura</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Realizamos envíos a todo el territorio nacional a través de operadores logísticos aliados.</p>
              <p>Envío gratis en compras superiores a <strong className="text-foreground">$50.000 COP</strong>.</p>
              <p>Por ahora no realizamos envíos internacionales.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <RefreshCw className="h-6 w-6 text-accent" />
              <CardTitle>Política de devoluciones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Tienes <strong className="text-foreground">15 días calendario</strong> desde la recepción para solicitar una devolución.</p>
              <p>El producto debe estar en perfecto estado, sin uso y con su empaque original.</p>
              <p>Inicia el proceso desde la sección <Link href="/contact" className="text-accent underline">Contacto</Link> indicando tu número de pedido.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <Clock className="h-6 w-6 text-accent" />
              <CardTitle>Tiempos de reembolso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Una vez recibido y validado el producto, el reembolso se procesa en un plazo de 5 a 10 días hábiles.</p>
              <p>El dinero será devuelto al medio de pago original.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
