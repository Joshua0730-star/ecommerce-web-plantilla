"use client"

import { useState, useMemo } from "react"
import { FilterSidebar } from "@/components/catalog/filter-sidebar"
import { SortDropdown, type SortOption } from "@/components/catalog/sort-dropdown"
import { Button } from "@/components/ui/button"
import { Grid, List, Percent, Clock } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const outletProducts = [
  {
    id: "out1",
    name: "Snapback Classic Black - Outlet",
    price: 49900,
    originalPrice: 89900,
    image: "/placeholder.svg?key=outlet1",
    category: "Snapback",
    rating: 4.5,
    reviews: 89,
    colors: ["#000000", "#FFFFFF"],
    sizes: ["M", "L"],
    discount: 44,
    stock: 5,
  },
  {
    id: "out2",
    name: "Dad Hat Vintage - Última Pieza",
    price: 39900,
    originalPrice: 69900,
    image: "/placeholder.svg?key=outlet2",
    category: "Dad Hat",
    rating: 4.3,
    reviews: 67,
    colors: ["#8B4513"],
    sizes: ["Ajustable"],
    discount: 43,
    stock: 1,
    isLastPiece: true,
  },
  {
    id: "out3",
    name: "Trucker Mesh Blue - Oferta",
    price: 54900,
    originalPrice: 79900,
    image: "/placeholder.svg?key=outlet3",
    category: "Trucker",
    rating: 4.6,
    reviews: 123,
    colors: ["#4169E1", "#FFFFFF"],
    sizes: ["Ajustable"],
    discount: 31,
    stock: 8,
  },
  {
    id: "out4",
    name: "Bucket Hat Urban - Descuento",
    price: 64900,
    originalPrice: 94900,
    image: "/placeholder.svg?key=outlet4",
    category: "Bucket",
    rating: 4.4,
    reviews: 45,
    colors: ["#000000", "#808080"],
    sizes: ["M", "L"],
    discount: 32,
    stock: 3,
  },
]

export default function OutletPage() {
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [priceRange, setPriceRange] = useState<[number, number]>([20000, 100000])
  const [sortBy, setSortBy] = useState<SortOption>("price-low-high")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  const handleFilterChange = (sectionId: string, optionId: string, checked: boolean) => {
    setSelectedFilters((prev) => {
      const sectionFilters = prev[sectionId] || []
      if (checked) {
        return {
          ...prev,
          [sectionId]: [...sectionFilters, optionId],
        }
      } else {
        return {
          ...prev,
          [sectionId]: sectionFilters.filter((id) => id !== optionId),
        }
      }
    })
  }

  const handleClearFilters = () => {
    setSelectedFilters({})
    setPriceRange([20000, 100000])
  }

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...outletProducts]

    filtered = filtered.filter((product) => product.price >= priceRange[0] && product.price <= priceRange[1])

    switch (sortBy) {
      case "price-low-high":
        filtered.sort((a, b) => a.price - b.price)
        break
      case "price-high-low":
        filtered.sort((a, b) => b.price - a.price)
        break
      case "rating":
        filtered.sort((a, b) => b.rating - a.rating)
        break
      default:
        filtered.sort((a, b) => b.discount - a.discount)
        break
    }

    return filtered
  }, [selectedFilters, priceRange, sortBy])

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-red-100 text-red-600 px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Percent className="h-4 w-4" />
            Ofertas Especiales
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            <span className="font-serif italic text-accent">Outlet</span> Cap's Bro
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Encuentra increíbles descuentos en nuestros productos seleccionados. ¡Ofertas por tiempo limitado!
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Card className="bg-gradient-to-r from-red-50 to-red-100 border-red-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center">
                  <Percent className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-red-700">Hasta 50% OFF</h3>
                  <p className="text-red-600">En productos seleccionados</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center">
                  <Clock className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-orange-700">Últimas Piezas</h3>
                  <p className="text-orange-600">Stock limitado disponible</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-8">
          {/* Filters Sidebar */}
          <FilterSidebar
            selectedFilters={selectedFilters}
            onFilterChange={handleFilterChange}
            onPriceChange={setPriceRange}
            onClearFilters={handleClearFilters}
            priceRange={priceRange}
          />

          {/* Main Content */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-6 p-4 bg-card/50 rounded-lg border border-border/50">
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">
                  {filteredAndSortedProducts.length} ofertas encontradas
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center border border-border rounded-lg p-1">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                    className="h-8 w-8 p-0"
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="h-8 w-8 p-0"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
                <SortDropdown value={sortBy} onChange={setSortBy} />
              </div>
            </div>

            {/* Products Grid with Special Outlet Layout */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAndSortedProducts.map((product) => (
                <Card key={product.id} className="group hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    <div className="relative">
                      <img
                        src={product.image || "/placeholder.svg"}
                        alt={product.name}
                        className="w-full h-64 object-cover rounded-t-lg"
                      />
                      <div className="absolute top-3 left-3 flex flex-col gap-2">
                        <Badge variant="destructive" className="text-xs font-bold">
                          -{product.discount}%
                        </Badge>
                        {product.isLastPiece && (
                          <Badge variant="secondary" className="text-xs">
                            Última pieza
                          </Badge>
                        )}
                      </div>
                      <div className="absolute bottom-3 right-3 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                        Stock: {product.stock}
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="font-medium line-clamp-2">{product.name}</h3>
                        <p className="text-sm text-muted-foreground">{product.category}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg text-red-600">
                          {new Intl.NumberFormat("es-CO", {
                            style: "currency",
                            currency: "COP",
                            minimumFractionDigits: 0,
                          }).format(product.price)}
                        </span>
                        <span className="text-sm text-muted-foreground line-through">
                          {new Intl.NumberFormat("es-CO", {
                            style: "currency",
                            currency: "COP",
                            minimumFractionDigits: 0,
                          }).format(product.originalPrice)}
                        </span>
                      </div>

                      <div className="text-xs text-green-600 font-medium">
                        Ahorras{" "}
                        {new Intl.NumberFormat("es-CO", {
                          style: "currency",
                          currency: "COP",
                          minimumFractionDigits: 0,
                        }).format(product.originalPrice - product.price)}
                      </div>

                      <Button className="w-full" size="sm">
                        {product.stock <= 2 ? "¡Últimas unidades!" : "Agregar al carrito"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
