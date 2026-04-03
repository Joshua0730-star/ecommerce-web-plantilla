"use client"

import { useState, useMemo } from "react"
import { FilterSidebar } from "@/components/catalog/filter-sidebar"
import { ProductGrid } from "@/components/catalog/product-grid"
import { SortDropdown, type SortOption } from "@/components/catalog/sort-dropdown"
import { Button } from "@/components/ui/button"
import { Grid, List } from "lucide-react"

const dadHatProducts = [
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
    isBestseller: true,
  },
  {
    id: "10",
    name: "Dad Hat Cotton Black Minimal",
    price: 59900,
    image: "/placeholder.svg?key=dadhat2",
    category: "Dad Hat",
    rating: 4.6,
    reviews: 134,
    colors: ["#000000", "#FFFFFF", "#808080"],
    sizes: ["Ajustable"],
  },
  {
    id: "11",
    name: "Dad Hat Washed Denim Blue",
    price: 74900,
    image: "/placeholder.svg?key=dadhat3",
    category: "Dad Hat",
    rating: 4.7,
    reviews: 76,
    colors: ["#4169E1", "#000080", "#FFFFFF"],
    sizes: ["Ajustable"],
    isNew: true,
  },
]

export default function DadHatPage() {
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [priceRange, setPriceRange] = useState<[number, number]>([40000, 150000])
  const [sortBy, setSortBy] = useState<SortOption>("featured")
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
    setPriceRange([40000, 150000])
  }

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...dadHatProducts]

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
      case "newest":
        filtered.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0))
        break
      case "bestseller":
        filtered.sort((a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0))
        break
    }

    return filtered
  }, [selectedFilters, priceRange, sortBy])

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <span>Inicio</span>
          <span>/</span>
          <span>Colecciones</span>
          <span>/</span>
          <span className="text-foreground">Dad Hat</span>
        </nav>

        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Colección <span className="font-serif italic text-accent">Dad Hat</span>
          </h1>
          <p className="text-xl text-muted-foreground">
            Gorras casuales con visera curva y ajuste cómodo. El estilo relajado que nunca pasa de moda.
          </p>
        </div>

        <div className="flex gap-8">
          <FilterSidebar
            selectedFilters={selectedFilters}
            onFilterChange={handleFilterChange}
            onPriceChange={setPriceRange}
            onClearFilters={handleClearFilters}
            priceRange={priceRange}
          />

          <div className="flex-1">
            <div className="flex items-center justify-between mb-6 p-4 bg-card/50 rounded-lg border border-border/50">
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">
                  {filteredAndSortedProducts.length} productos encontrados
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

            <ProductGrid products={filteredAndSortedProducts} loading={false} />
          </div>
        </div>
      </div>
    </div>
  )
}
