"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Heart, ShoppingBag, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ProductQuickAdd } from "@/components/product/product-quick-add"

type Product = {
  id: string
  name: string
  slug: string
  price: number
  originalPrice: number | null
  category: string | null
  colors: string[]
  sizes: string[]
  isNew: boolean
  isLimited: boolean
  isBestseller: boolean
  stock: number
  image?: string
  images: { id: string; url: string; alt: string | null; sortOrder: number }[]
}

function ProductCard({ product }: { product: Product }) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const getMainImage = () => {
    if (product.images && product.images.length > 0) {
      return product.images[0].url
    }
    if (product.image) {
      return product.image
    }
    return "/placeholder.svg"
  }

  const getDiscountPercentage = () => {
    if (!product.originalPrice || product.originalPrice <= product.price) return 0
    return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
  }

  const mainImage = getMainImage()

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
            stock: product.stock ?? 0,
            image: mainImage,
          }}
        >
          <Button className="w-full" size="sm">
            <ShoppingBag className="h-4 w-4 mr-2" />
            Agregar al carrito
          </Button>
        </ProductQuickAdd>
      </div>

      <CardContent className="p-0">
        <Link href={`/products/${product.slug || product.id}`} className="block">
          <div className="relative aspect-square overflow-hidden">
            <img
              src={mainImage}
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
              {product.originalPrice && product.originalPrice > product.price && (
                <Badge variant="secondary">
                  -{getDiscountPercentage()}%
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
              <span className="text-lg font-bold text-foreground">{formatPrice(product.price)}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-sm text-muted-foreground line-through">{formatPrice(product.originalPrice)}</span>
              )}
            </div>
          </div>
        </Link>
      </CardContent>
    </Card>
  )
}

function ProductSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="aspect-square bg-muted animate-pulse" />
        <div className="p-4 space-y-3">
          <div className="h-3 bg-muted animate-pulse rounded w-1/3" />
          <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
          <div className="h-5 bg-muted animate-pulse rounded w-1/4" />
        </div>
      </CardContent>
    </Card>
  )
}

export function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/products?limit=4&isNew=true", { cache: "no-store" })
        const data = await res.json()

        if (!res.ok) {
          throw new Error("Error fetching products")
        }

        setProducts(data.products || [])
      } catch (err) {
        console.error("Error loading featured products:", err)
        setError("Error al cargar productos")
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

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
            Descubre nuestra selección curada de gorras premium que están marcando tendencia
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {loading ? (
            <>
              <ProductSkeleton />
              <ProductSkeleton />
              <ProductSkeleton />
              <ProductSkeleton />
            </>
          ) : error ? (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">{error}</p>
            </div>
          ) : products.length === 0 ? (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">No hay productos disponibles</p>
            </div>
          ) : (
            products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))
          )}
        </div>

        <div className="text-center">
          <Button variant="outline" size="lg" asChild>
            <Link href="/collections">
              Ver toda la colección
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}