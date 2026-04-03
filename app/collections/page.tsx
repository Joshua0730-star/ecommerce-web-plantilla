"use client"

import { useState, useMemo } from "react"
import { Header } from "@/components/header/header"
import { FilterSidebar } from "@/components/catalog/filter-sidebar"
import { ProductGrid } from "@/components/catalog/product-grid"
import { SortDropdown, type SortOption } from "@/components/catalog/sort-dropdown"
import { Button } from "@/components/ui/button"
import { Grid, List } from "lucide-react"

// Mock data - En una aplicación real, esto vendría de una API
const mockProducts = [
  {
    id: "1",
    name: "Snapback Premium Black Edition",
    price: 89900,
    originalPrice: 119900,
    image: "/black-premium-snapback-cap-with-embroidered-logo.jpg",
    category: "Snapback",
    rating: 4.9,
    reviews: 127,
    colors: ["#000000", "#FFFFFF", "#8B4513"],
    sizes: ["S", "M", "L", "XL"],
    isNew: true,
    isBestseller: true,
  },
  {
    id: "2",
    name: "Dad Hat Vintage Beige Classic",
    price: 69900,
    image: "/beige-vintage-dad-hat-with-curved-visor.jpg",
    category: "Dad Hat",
    rating: 4.8,
    reviews: 89,
    colors: ["#F5F5DC", "#8B4513", "#000000"],
    sizes: ["Ajustable"],
  },
  {
    id: "3",
    name: "Trucker Mesh White Retro",
    price: 79900,
    image: "/white-trucker-cap-with-mesh-back.jpg",
    category: "Trucker",
    rating: 4.7,
    reviews: 156,
    colors: ["#FFFFFF", "#000000", "#FF0000"],
    sizes: ["Ajustable"],
    isLimited: true,
  },
  {
    id: "4",
    name: "Bucket Hat Streetwear Urban",
    price: 94900,
    image: "/black-bucket-hat-with-urban-streetwear-design.jpg",
    category: "Bucket",
    rating: 4.9,
    reviews: 203,
    colors: ["#000000", "#FFFFFF", "#808080"],
    sizes: ["S", "M", "L"],
    isNew: true,
  },
  // Agregar más productos para demostrar la funcionalidad
  {
    id: "5",
    name: "Fitted Cap Navy Professional",
    price: 99900,
    image: "/placeholder.svg?key=fitted1",
    category: "Fitted",
    rating: 4.6,
    reviews: 78,
    colors: ["#000080", "#000000", "#FFFFFF"],
    sizes: ["7", "7 1/4", "7 1/2", "7 3/4"],
  },
  {
    id: "6",
    name: "Beanie Knit Gray Winter",
    price: 49900,
    originalPrice: 69900,
    image: "/placeholder.svg?key=beanie1",
    category: "Beanie",
    rating: 4.5,
    reviews: 92,
    colors: ["#808080", "#000000", "#FFFFFF"],
    sizes: ["Único"],
  },
]

export default function CollectionsPage() {
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [priceRange, setPriceRange] = useState<[number, number]>([20000, 200000])
  const [sortBy, setSortBy] = useState<SortOption>("featured")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [loading, setLoading] = useState(false)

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
    setPriceRange([20000, 200000])
  }

  const filteredAndSortedProducts = useMemo(() => {
    const filtered = mockProducts.filter((product) => {
      // Filter by price range
      if (product.price < priceRange[0] || product.price > priceRange[1]) {
        return false
      }

      // Filter by selected filters
      for (const [sectionId, filterIds] of Object.entries(selectedFilters)) {
        if (filterIds.length === 0) continue

        switch (sectionId) {
          case "category":
            if (!filterIds.some((id) => product.category.toLowerCase().includes(id))) {
              return false
            }
            break
          case "color":
            // Simplified color matching - in real app, you'd have proper color mapping
            break
          case "size":
            if (!filterIds.some((id) => product.sizes.some((size) => size.toLowerCase().includes(id)))) {
              return false
            }
            break
        }
      }

      return true
    })

    // Sort products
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
      case "newest":
        filtered.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0))
        break
      case "bestseller":
        filtered.sort((a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0))
        break
      default:
        // Featured - keep original order
        break
    }

    return filtered
  }, [selectedFilters, priceRange, sortBy])

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <span>Inicio</span>
          <span>/</span>
          <span className="text-foreground">Colecciones</span>
        </nav>

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Todas las <span className="font-serif italic text-accent">Colecciones</span>
          </h1>
          <p className="text-xl text-muted-foreground">
            Descubre nuestra colección completa de gorras premium diseñadas para cada estilo
          </p>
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
                  {filteredAndSortedProducts.length} productos encontrados
                </span>
              </div>

              <div className="flex items-center gap-4">
                {/* View Mode Toggle */}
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

                {/* Sort Dropdown */}
                <SortDropdown value={sortBy} onChange={setSortBy} />
              </div>
            </div>

            {/* Products Grid */}
            <ProductGrid products={filteredAndSortedProducts} loading={loading} />

            {/* Load More Button */}
            {filteredAndSortedProducts.length > 0 && (
              <div className="text-center mt-12">
                <Button variant="outline" size="lg">
                  Cargar más productos
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
