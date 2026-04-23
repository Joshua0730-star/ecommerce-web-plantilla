"use client"

import Link from "next/link"
import { Heart, ShoppingBag, Star, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ProductQuickAdd } from "@/components/product/product-quick-add"

interface Product {
  id: string
  name: string
  price: number
  originalPrice?: number
  image: string
  category: string
  rating: number
  reviews: number
  isNew?: boolean
  isLimited?: boolean
}

const featuredProducts: Product[] = [
  {
    id: "1",
    name: "Snapback Premium Black",
    price: 89900,
    originalPrice: 119900,
    image: "/black-premium-snapback-cap-with-embroidered-logo.jpg",
    category: "Snapback",
    rating: 4.9,
    reviews: 127,
    isNew: true,
  },
  {
    id: "2",
    name: "Dad Hat Vintage Beige",
    price: 69900,
    image: "/beige-vintage-dad-hat-with-curved-visor.jpg",
    category: "Dad Hat",
    rating: 4.8,
    reviews: 89,
  },
  {
    id: "3",
    name: "Trucker Mesh White",
    price: 79900,
    image: "/white-trucker-cap-with-mesh-back.jpg",
    category: "Trucker",
    rating: 4.7,
    reviews: 156,
    isLimited: true,
  },
  {
    id: "4",
    name: "Bucket Hat Streetwear",
    price: 94900,
    image: "/black-bucket-hat-with-urban-streetwear-design.jpg",
    category: "Bucket",
    rating: 4.9,
    reviews: 203,
    isNew: true,
  },
]

function ProductCard({ product }: { product: Product }) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  return (
    <Card className="group overflow-hidden border-border/50 hover:border-accent/50 transition-all duration-300 hover-lift relative">
      <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
        <Button size="sm" variant="secondary" className="h-8 w-8 p-0">
          <Heart className="h-4 w-4" />
        </Button>
      </div>

      <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
        <ProductQuickAdd
          product={{
            id: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            stock: 10,
            image: product.image,
          }}
        >
          <Button className="w-full" size="sm">
            <ShoppingBag className="h-4 w-4 mr-2" />
            Agregar al carrito
          </Button>
        </ProductQuickAdd>
      </div>

      <CardContent className="p-0">
        <Link href={`/products/${product.id}`} className="block">
          <div className="relative aspect-square overflow-hidden">
            <img
              src={product.image || "/placeholder.svg"}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />

            <div className="absolute top-3 left-3 flex flex-col gap-2">
              {product.isNew && (
                <Badge variant="default" className="bg-accent text-accent-foreground">
                  Nuevo
                </Badge>
              )}
              {product.isLimited && <Badge variant="destructive">Limitado</Badge>}
              {product.originalPrice && (
                <Badge variant="secondary">
                  -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                </Badge>
              )}
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide">{product.category}</div>
              <h3 className="font-medium text-foreground group-hover:text-accent transition-colors">{product.name}</h3>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-medium">{product.rating}</span>
              </div>
              <span className="text-xs text-muted-foreground">({product.reviews})</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-foreground">{formatPrice(product.price)}</span>
              {product.originalPrice && (
                <span className="text-sm text-muted-foreground line-through">{formatPrice(product.originalPrice)}</span>
              )}
            </div>
          </div>
        </Link>
      </CardContent>
    </Card>
  )
}

export function FeaturedProducts() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <Badge variant="outline" className="w-fit mx-auto">
            Productos destacados
          </Badge>
          <h2 className="text-4xl lg:text-5xl font-bold tracking-tight">
            Lo mas <span className="font-serif italic text-accent">exclusivo</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Descubre nuestra seleccion curada de gorras premium que estan marcando tendencia
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="text-center">
          <Button variant="outline" size="lg" asChild>
            <Link href="/collections">
              Ver toda la coleccion
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}