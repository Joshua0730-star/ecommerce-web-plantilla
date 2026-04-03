"use client"

import { useState, useMemo } from "react"
import { FilterSidebar } from "@/components/catalog/filter-sidebar"
import { ProductGrid } from "@/components/catalog/product-grid"
import { SortDropdown, type SortOption } from "@/components/catalog/sort-dropdown"
import { Button } from "@/components/ui/button"
import { Grid, List } from "lucide-react"

const snapbackProducts = [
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
    id: "7",
    name: "Snapback Urban Red Street",
    price: 94900,
    image: "/placeholder.svg?key=snapback2",
    category: "Snapback",
    rating: 4.8,
    reviews: 98,
    colors: ["#FF0000", "#000000", "#FFFFFF"],
    sizes: ["S", "M", "L", "XL"],
    isNew: true,
  },
  {
    id: "8",
    name: "Snapback Classic Navy Blue",
    price: 79900,
    image: "/placeholder.svg?key=snapback3",
    category: "Snapback",
    rating: 4.7,
    reviews: 156,
    colors: ["#000080", "#FFFFFF", "#808080"],
    sizes: ["S", "M", "L", "XL"],
  },
  {
    id: "9",
    name: "Snapback Limited Gold Edition",
    price: 129900,
    originalPrice: 159900,
    image: "/placeholder.svg?key=snapback4",
    category: "Snapback",
    rating: 4.9,
    reviews: 67,
    colors: ["#FFD700", "#000000", "#FFFFFF"],
    sizes: ["M", "L", "XL"],
    isLimited: true,
  },
]

export default function SnapbackPage() {
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [priceRange, setPriceRange] = useState<[number, number]>([50000, 200000])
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
    setPriceRange([50000, 200000])
  }

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...snapbackProducts]

    // Filter by price range
    filtered = filtered.filter((product) => product.price >= priceRange[0] && product.price <= priceRange[1])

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
    }

    return filtered
  }, [selectedFilters, priceRange, sortBy])

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <span>Inicio</span>
          <span>/</span>
          <span>Colecciones</span>
          <span>/</span>
          <span className="text-foreground">Snapback</span>
        </nav>

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Colección <span className="font-serif italic text-accent">Snapback</span>
          </h1>
          <p className="text-xl text-muted-foreground">
            Gorras ajustables con visera plana y estilo urbano. Perfectas para un look moderno y versátil.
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
            <ProductGrid products={filteredAndSortedProducts} loading={false} />
          </div>
        </div>
      </div>
    </div>
  )
}
