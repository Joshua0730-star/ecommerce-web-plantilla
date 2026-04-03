"use client"
import { Crown, Sparkles, Palette } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"

const exclusiveProducts = [
  {
    id: "ex1",
    name: "Limited Edition Gold Crown",
    price: 199900,
    originalPrice: 249900,
    image: "/placeholder.svg?key=exclusive1",
    category: "Edición Limitada",
    rating: 5.0,
    reviews: 23,
    colors: ["#FFD700", "#000000"],
    sizes: ["M", "L", "XL"],
    isLimited: true,
    limitedQuantity: 50,
    remaining: 12,
  },
  {
    id: "ex2",
    name: "Artist Collab Street Art",
    price: 149900,
    image: "/placeholder.svg?key=exclusive2",
    category: "Colaboraciones",
    rating: 4.9,
    reviews: 67,
    colors: ["#FF6B6B", "#4ECDC4", "#45B7D1"],
    sizes: ["S", "M", "L", "XL"],
    isNew: true,
    artist: "Carlos Vega",
  },
  {
    id: "ex3",
    name: "Custom Design Your Own",
    price: 129900,
    image: "/placeholder.svg?key=exclusive3",
    category: "Personalizadas",
    rating: 4.8,
    reviews: 156,
    colors: ["custom"],
    sizes: ["Todos"],
    isCustomizable: true,
  },
]

export default function ExclusivesPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Crown className="h-4 w-4" />
            Colección Exclusiva
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Piezas <span className="font-serif italic text-accent">Exclusivas</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Diseños únicos, ediciones limitadas y colaboraciones especiales que no encontrarás en ningún otro lugar.
          </p>
        </div>

        {/* Categories */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card className="group hover:shadow-lg transition-shadow">
            <CardContent className="pt-6 text-center space-y-4">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto group-hover:bg-accent/20 transition-colors">
                <Sparkles className="h-8 w-8 text-accent" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Edición Limitada</h3>
                <p className="text-muted-foreground mb-4">
                  Piezas únicas con producción limitada. Una vez agotadas, no vuelven.
                </p>
                <Button asChild variant="outline">
                  <Link href="/exclusives/limited-edition">Ver colección</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-shadow">
            <CardContent className="pt-6 text-center space-y-4">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto group-hover:bg-accent/20 transition-colors">
                <Crown className="h-8 w-8 text-accent" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Colaboraciones</h3>
                <p className="text-muted-foreground mb-4">
                  Diseños especiales creados en colaboración con artistas y marcas reconocidas.
                </p>
                <Button asChild variant="outline">
                  <Link href="/exclusives/collaborations">Ver colección</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="group hover:shadow-lg transition-shadow">
            <CardContent className="pt-6 text-center space-y-4">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto group-hover:bg-accent/20 transition-colors">
                <Palette className="h-8 w-8 text-accent" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Personalizadas</h3>
                <p className="text-muted-foreground mb-4">Crea tu gorra única con nuestro diseñador personalizado.</p>
                <Button asChild variant="outline">
                  <Link href="/exclusives/custom">Personalizar</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Featured Products */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Productos destacados</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {exclusiveProducts.map((product) => (
              <Card key={product.id} className="group hover:shadow-lg transition-shadow">
                <CardContent className="p-0">
                  <div className="relative">
                    <img
                      src={product.image || "/placeholder.svg"}
                      alt={product.name}
                      className="w-full h-64 object-cover rounded-t-lg"
                    />
                    <div className="absolute top-3 left-3 flex flex-col gap-2">
                      {product.isLimited && (
                        <Badge variant="destructive" className="text-xs">
                          Limitado
                        </Badge>
                      )}
                      {product.isNew && (
                        <Badge variant="secondary" className="text-xs">
                          Nuevo
                        </Badge>
                      )}
                      {product.isCustomizable && (
                        <Badge className="text-xs bg-purple-500 hover:bg-purple-600">Personalizable</Badge>
                      )}
                    </div>
                    {product.remaining && (
                      <div className="absolute bottom-3 left-3 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                        Solo {product.remaining} disponibles
                      </div>
                    )}
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <p className="text-sm text-accent font-medium mb-1">{product.category}</p>
                      <h3 className="font-semibold text-lg line-clamp-2">{product.name}</h3>
                      {product.artist && <p className="text-sm text-muted-foreground">Por {product.artist}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">
                        {new Intl.NumberFormat("es-CO", {
                          style: "currency",
                          currency: "COP",
                          minimumFractionDigits: 0,
                        }).format(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-sm text-muted-foreground line-through">
                          {new Intl.NumberFormat("es-CO", {
                            style: "currency",
                            currency: "COP",
                            minimumFractionDigits: 0,
                          }).format(product.originalPrice)}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Button asChild className="flex-1">
                        <Link href={`/products/${product.id}`}>Ver detalles</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-accent/10 to-accent/5 rounded-2xl p-12 text-center">
          <h2 className="text-3xl font-bold mb-4">¿Quieres ser el primero en saber?</h2>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            Suscríbete a nuestro newsletter y recibe notificaciones sobre nuevas ediciones limitadas y colaboraciones
            exclusivas antes que nadie.
          </p>
          <div className="flex max-w-md mx-auto gap-2">
            <input
              type="email"
              placeholder="tu@email.com"
              className="flex-1 px-4 py-2 rounded-lg border border-border bg-background"
            />
            <Button>Suscribirse</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
