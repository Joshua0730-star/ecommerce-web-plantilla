"use client"

import { Card, CardContent } from "@/components/ui/card"
import { ProductCard } from "@/components/home/featured-products"

export function FeaturedProductsSkeleton() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <div className="h-6 w-32 bg-muted animate-pulse rounded mx-auto" />
          <div className="h-12 w-96 bg-muted animate-pulse rounded mx-auto" />
          <div className="h-6 w-[500px] bg-muted animate-pulse rounded mx-auto" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="aspect-square bg-muted animate-pulse" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-muted animate-pulse rounded w-1/3" />
                  <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                  <div className="h-5 bg-muted animate-pulse rounded w-1/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

export function FeaturedProductsError() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center py-12">
          <p className="text-muted-foreground">No se pudieron cargar los productos destacados</p>
        </div>
      </div>
    </section>
  )
}