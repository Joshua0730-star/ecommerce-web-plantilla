"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

type CategoryData = {
  name: string
  slug: string
  count: number
  image: string | null
}

function CategoryCard({ category }: { category: CategoryData }) {
  return (
    <Link href={`/collections?category=${category.slug}`} className="block">
      <Card className="group overflow-hidden border-border/50 hover:border-accent/50 transition-all duration-300 hover-lift">
        <CardContent className="p-0">
          <div className="relative aspect-[4/3] overflow-hidden">
            <img
              src={category.image || "/placeholder.svg"}
              alt={category.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

            <div className="absolute bottom-4 left-4 right-4 text-white">
              <h3 className="text-xl font-bold mb-1">{category.name}</h3>
              <div className="text-xs text-white/60">{category.count} productos</div>
            </div>

            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Button size="sm" variant="secondary">
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

function CategorySkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="aspect-[4/3] bg-muted animate-pulse" />
      </CardContent>
    </Card>
  )
}

export function CategoriesSection() {
  const [categories, setCategories] = useState<CategoryData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/filters", { cache: "no-store" })
        const data = await res.json()

        if (!res.ok) {
          throw new Error("Error fetching categories")
        }

        const categoryOptions = data.filters?.category?.options || []
        
        const mappedCategories: CategoryData[] = categoryOptions.map((cat: any) => ({
          name: cat.label,
          slug: cat.id,
          count: cat.count,
          image: null
        }))

        if (mappedCategories.length > 0) {
          const productsRes = await fetch(`/api/products?limit=${mappedCategories.length}`, { cache: "no-store" })
          const productsData = await productsRes.json()
          
          if (productsRes.ok && productsData.products) {
            const categoryImages: Record<string, string> = {}
            
            for (const product of productsData.products) {
              if (product.category && !categoryImages[product.category.toLowerCase()]) {
                if (product.images && product.images.length > 0) {
                  categoryImages[product.category.toLowerCase()] = product.images[0].url
                } else if (product.image) {
                  categoryImages[product.category.toLowerCase()] = product.image
                }
              }
            }

            mappedCategories.forEach(cat => {
              const key = cat.name.toLowerCase()
              cat.image = categoryImages[key] || null
            })
          }
        }

        setCategories(mappedCategories)
      } catch (err) {
        console.error("Error loading categories:", err)
        setError("Error al cargar categorías")
      } finally {
        setLoading(false)
      }
    }

    fetchCategories()
  }, [])

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <h2 className="text-4xl lg:text-5xl font-bold tracking-tight">
            Explora por <span className="font-serif italic text-accent">categoría</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Encuentra el estilo perfecto para cada ocasión y personalidad
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <>
              <CategorySkeleton />
              <CategorySkeleton />
              <CategorySkeleton />
            </>
          ) : error ? (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">{error}</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">No hay categorías disponibles</p>
            </div>
          ) : (
            categories.map((category) => (
              <CategoryCard key={category.slug} category={category} />
            ))
          )}
        </div>
      </div>
    </section>
  )
}