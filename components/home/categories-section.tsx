"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface Category {
  id: string
  name: string
  description: string
  image: string
  href: string
  productCount: number
}

const categories: Category[] = [
  {
    id: "snapback",
    name: "Snapback",
    description: "Estilo urbano con visera plana",
    image: "/collection-of-snapback-caps-with-flat-visor-urban-.jpg",
    href: "/collections/snapback",
    productCount: 45,
  },
  {
    id: "dad-hat",
    name: "Dad Hat",
    description: "Comodidad casual para el día a día",
    image: "/dad-hat-collection-with-curved-visor-casual-style.jpg",
    href: "/collections/dad-hat",
    productCount: 32,
  },
  {
    id: "trucker",
    name: "Trucker",
    description: "Clásico vintage con malla transpirable",
    image: "/trucker-caps-with-mesh-back-vintage-style.jpg",
    href: "/collections/trucker",
    productCount: 28,
  },
  {
    id: "bucket",
    name: "Bucket Hat",
    description: "Protección solar con estilo streetwear",
    image: "/bucket-hats-streetwear-style-sun-protection.jpg",
    href: "/collections/bucket",
    productCount: 18,
  },
  {
    id: "fitted",
    name: "Fitted",
    description: "Ajuste perfecto sin correa trasera",
    image: "/fitted-caps-perfect-fit-no-back-strap.jpg",
    href: "/collections/fitted",
    productCount: 24,
  },
  {
    id: "beanie",
    name: "Beanie",
    description: "Gorros de punto para clima frío",
    image: "/knit-beanies-winter-hats-cold-weather.jpg",
    href: "/collections/beanie",
    productCount: 15,
  },
]

function CategoryCard({ category }: { category: Category }) {
  return (
    <Link href={category.href} className="block">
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
              <p className="text-sm text-white/80 mb-2">{category.description}</p>
              <div className="text-xs text-white/60">{category.productCount} productos</div>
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

export function CategoriesSection() {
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
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </div>
    </section>
  )
}
