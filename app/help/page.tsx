import Link from "next/link"
import { Home, HelpCircle, Package, CreditCard, RefreshCw, Truck, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

export const metadata = {
  title: "Centro de Ayuda | ShopyJay",
  description: "Encuentra respuestas a las preguntas más frecuentes sobre ShopyJay.",
}

const topics = [
  { icon: Package, title: "Pedidos", desc: "Estado, modificación y seguimiento" },
  { icon: Truck, title: "Envíos", desc: "Tiempos y cobertura de entrega" },
  { icon: RefreshCw, title: "Devoluciones", desc: "Cómo devolver o cambiar un producto" },
  { icon: CreditCard, title: "Pagos", desc: "Métodos disponibles y seguridad" },
  { icon: Shield, title: "Cuenta", desc: "Acceso, datos y privacidad" },
  { icon: HelpCircle, title: "Producto", desc: "Tallas, materiales y cuidados" },
]

const faqs = [
  {
    q: "¿Cuánto tarda en llegar mi pedido?",
    a: "Los pedidos se procesan en 24h hábiles. La entrega tarda entre 2 y 5 días hábiles dependiendo de la ciudad.",
  },
  {
    q: "¿Puedo modificar o cancelar mi pedido?",
    a: "Sí, puedes hacerlo dentro de las 2 horas posteriores a la compra contactándonos desde la sección Contacto.",
  },
  {
    q: "¿Cómo rastreo mi pedido?",
    a: "Una vez despachado recibirás un correo con el número de guía y el enlace de seguimiento.",
  },
  {
    q: "¿Qué métodos de pago aceptan?",
    a: "Tarjetas de crédito/débito, PSE y pagos contra entrega en ciudades seleccionadas.",
  },
  {
    q: "¿Tienen tienda física?",
    a: "Por ahora ShopyJay opera 100% en línea. Estamos trabajando para abrir nuestro primer punto físico.",
  },
]

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/"><Home className="h-4 w-4" /></Link>
          </Button>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">Centro de Ayuda</span>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Centro de <span className="font-serif italic text-accent">Ayuda</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Resolvemos tus dudas para que tu experiencia en ShopyJay sea excelente.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
          {topics.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="hover-lift">
              <CardHeader className="flex flex-row items-center gap-3">
                <Icon className="h-6 w-6 text-accent" />
                <CardTitle className="text-lg">{title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{desc}</CardContent>
            </Card>
          ))}
        </div>

        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">Preguntas frecuentes</h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem value={`item-${i}`} key={i}>
                <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="mt-10 text-center">
            <p className="text-muted-foreground mb-4">¿No encuentras lo que buscas?</p>
            <Button asChild>
              <Link href="/contact">Contáctanos</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
