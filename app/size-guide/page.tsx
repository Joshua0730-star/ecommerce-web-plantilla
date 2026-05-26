import Link from "next/link"
import { Home, Ruler } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export const metadata = {
  title: "Guía de Tallas | ShopyJay",
  description: "Encuentra la talla ideal para tus productos ShopyJay.",
}

const sizes = [
  { size: "S", cm: "54 - 55", in: "21.3 - 21.7" },
  { size: "M", cm: "56 - 57", in: "22.0 - 22.4" },
  { size: "L", cm: "58 - 59", in: "22.8 - 23.2" },
  { size: "XL", cm: "60 - 61", in: "23.6 - 24.0" },
  { size: "Ajustable", cm: "54 - 61", in: "21.3 - 24.0" },
]

export default function SizeGuidePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/"><Home className="h-4 w-4" /></Link>
          </Button>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">Guía de Tallas</span>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Guía de <span className="font-serif italic text-accent">Tallas</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Sigue estos pasos para encontrar la talla perfecta y disfrutar al máximo tus productos ShopyJay.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <Card className="lg:col-span-1">
            <CardHeader className="flex flex-row items-center gap-3">
              <Ruler className="h-6 w-6 text-accent" />
              <CardTitle>Cómo medir</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>1. Toma una cinta métrica flexible.</p>
              <p>2. Mide la circunferencia de tu cabeza, aproximadamente 1 cm por encima de las orejas y cejas.</p>
              <p>3. La cinta debe quedar firme pero no apretada.</p>
              <p>4. Compara la medida en cm con la tabla.</p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Tabla de tallas</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Talla</TableHead>
                    <TableHead>Circunferencia (cm)</TableHead>
                    <TableHead>Circunferencia (in)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sizes.map((s) => (
                    <TableRow key={s.size}>
                      <TableCell className="font-medium">{s.size}</TableCell>
                      <TableCell>{s.cm}</TableCell>
                      <TableCell>{s.in}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="text-xs text-muted-foreground mt-4">
                Las medidas son referenciales. Si estás entre dos tallas, recomendamos elegir la mayor.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-10">
          <p className="text-muted-foreground mb-4">¿Tienes dudas con la talla?</p>
          <Button asChild>
            <Link href="/contact">Habla con nosotros</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
