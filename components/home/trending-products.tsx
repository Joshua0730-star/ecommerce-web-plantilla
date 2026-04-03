"use client"

import Link from "next/link"
import { TrendingUp, ArrowRight, Flame } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface TrendingProduct {
  id: string
  name: string
  price: number
  image: string
  category: string
  trendingRank: number
  salesIncrease: number
}

const trendingProducts: TrendingProduct[] = [
  {
    id: "1",
    name: "Urban Snapback Black",
    price: 94900,
    image: "/black-urban-snapback-cap-premium-quality.jpg",
    category: "Snapback",
    trendingRank: 1,
    salesIncrease: 245,
  },
  {
    id: "2",
    name: "Retro Dad Hat Cream",
    price: 74900,
    image: "/cream-retro-dad-hat-vintage-style.jpg",
    category: "Dad Hat",
    trendingRank: 2,
    salesIncrease: 189,
  },
  {
    id: "3",
    name: "Streetwear Bucket Navy",
    price: 99900,
    image: "/navy-blue-bucket-hat-streetwear-style.jpg",
    category: "Bucket",
    trendingRank: 3,
    salesIncrease: 167,
  },
  {
    id: "4",
    name: "Classic Trucker Olive",
    price: 84900,
    image: "/olive-green-trucker-cap-mesh-back.jpg",
    category: "Trucker",
    trendingRank: 4,
    salesIncrease: 142,
  },
]

function TrendingProductCard({ product }: { product: TrendingProduct }) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  return (
    <Link
      href={`/products/${product.id}`}
      className="group block relative overflow-hidden rounded-lg bg-card border border-border/50 hover:border-accent/50 transition-all duration-300 hover-lift"
    >
      {/* Trending Rank Badge */}
      <div className="absolute top-4 left-4 z-10">
        <div className="flex items-center gap-1.5 bg-accent text-accent-foreground px-3 py-1.5 rounded-full text-sm font-bold">
          <Flame className="h-4 w-4" />#{product.trendingRank}
        </div>
      </div>

      {/* Sales Increase Badge */}
      <div className="absolute top-4 right-4 z-10">
        <Badge variant="secondary" className="flex items-center gap-1">
          <TrendingUp className="h-3 w-3" />+{product.salesIncrease}%
        </Badge>
      </div>

      {/* Product Image */}
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={product.image || "/placeholder.svg"}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      {/* Product Info */}
      <div className="p-5 space-y-2">
        <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{product.category}</div>
        <h3 className="text-lg font-bold text-foreground group-hover:text-accent transition-colors leading-tight">
          {product.name}
        </h3>
        <div className="flex items-center justify-between pt-1">
          <span className="text-xl font-bold text-foreground">{formatPrice(product.price)}</span>
          <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    </Link>
  )
}

export function TrendingProducts() {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="max-w-4xl mb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex items-center gap-2 bg-accent text-accent-foreground px-4 py-2 rounded-full">
              <Flame className="h-5 w-5" />
              <span className="text-sm font-bold uppercase tracking-wide">En tendencia</span>
            </div>
          </div>

          <h2 className="text-5xl lg:text-7xl font-bold tracking-tight leading-none mb-6">
            Lo que está
            <br />
            <span className="font-serif italic text-accent">arrasando</span> ahora
          </h2>

          <p className="text-xl text-muted-foreground leading-relaxed max-w-2xl">
            Las gorras más populares del momento. Descubre los estilos que están conquistando las calles y únete a la
            tendencia.
          </p>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {trendingProducts.map((product) => (
            <TrendingProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8 border-t border-border">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Actualizado cada hora</p>
            <p className="text-lg font-medium">Basado en ventas y búsquedas recientes</p>
          </div>
          <Button size="lg" asChild>
            <Link href="/trending">
              Ver todos los productos en tendencia
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
