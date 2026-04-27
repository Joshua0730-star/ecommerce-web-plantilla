"use client"

import { useState, useEffect, useMemo, useCallback, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Header } from "@/components/header/header"
import { FilterSidebar } from "@/components/catalog/filter-sidebar"
import { ProductGrid } from "@/components/catalog/product-grid"
import { SortDropdown, type SortOption } from "@/components/catalog/sort-dropdown"
import { Button } from "@/components/ui/button"
import { Grid, List } from "lucide-react"
import type { FilterSectionData } from "@/components/catalog/filter-sidebar"

type Product = {
  id: string
  name: string
  slug: string
  description: string | null
  price: number
  originalPrice: number | null
  currency: string
  category: string | null
  material: string | null
  colors: string[]
  sizes: string[]
  isNew: boolean
  isLimited: boolean
  isBestseller: boolean
  stock: number
  image?: string
  images: { id: string; url: string; alt: string | null; sortOrder: number }[]
}

type ProductsResponse = {
  products: Product[]
  pagination: {
    total: number
    limit: number
    offset: number
    hasMore: boolean
  }
}

type FiltersResponse = {
  filters: {
    category?: FilterSectionData
    collection?: FilterSectionData
    color?: FilterSectionData
    size?: FilterSectionData
  }
  metadata: {
    minPrice: number
    maxPrice: number
    totalProducts: number
  }
}

export default function CollectionsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [priceRange, setPriceRange] = useState<[number, number]>([20000, 200000])
  const [sortBy, setSortBy] = useState<SortOption>("featured")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [offset, setOffset] = useState(0)
  const [filterData, setFilterData] = useState<FiltersResponse["filters"] | null>(null)
  const [filterMetadata, setFilterMetadata] = useState<FiltersResponse["metadata"] | null>(null)
  const [filtersLoading, setFiltersLoading] = useState(true)

  const limit = 20

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const res = await fetch("/api/filters", { cache: "no-store" })
        const data: FiltersResponse = await res.json()
        if (res.ok) {
          setFilterData(data.filters)
          setFilterMetadata(data.metadata)
        }
      } catch (err) {
        console.error("Error loading filters:", err)
      } finally {
        setFiltersLoading(false)
      }
    }

    loadFilters()
  }, [])

  const fetchProducts = useCallback(async (reset = false) => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.set("limit", String(limit))
      params.set("offset", String(reset ? 0 : offset))

      if (selectedFilters.category?.length) {
        params.set("category", selectedFilters.category[0])
      }
      if (priceRange[0] > 20000) params.set("minPrice", String(priceRange[0]))
      if (priceRange[1] < 200000) params.set("maxPrice", String(priceRange[1]))
      if (selectedFilters.isNew?.length) params.set("isNew", "true")
      if (selectedFilters.isBestseller?.length) params.set("isBestseller", "true")

      const res = await fetch(`/api/products?${params.toString()}`)
      const data: ProductsResponse = await res.json()

      if (!res.ok) throw new Error(data.products ? "Error" : "Error fetching products")

      if (reset) {
        setProducts(data.products)
      } else {
        setProducts((prev) => [...prev, ...data.products])
      }
      setTotal(data.pagination.total)
      setOffset((prev) => prev + limit)
    } catch (err) {
      setError("Error al cargar productos")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [selectedFilters, priceRange, offset, limit])

  useEffect(() => {
    setOffset(0)
    fetchProducts(true)
  }, [selectedFilters, priceRange])

  useEffect(() => {
    fetchProducts(true)
  }, [])

  const handleFilterChange = (sectionId: string, optionId: string, checked: boolean) => {
    setSelectedFilters((prev) => {
      const sectionFilters = prev[sectionId] || []
      if (checked) {
        return { ...prev, [sectionId]: [optionId] }
      } else {
        return { ...prev, [sectionId]: sectionFilters.filter((id) => id !== optionId) }
      }
    })
  }

  const handleClearFilters = () => {
    setSelectedFilters({})
    setPriceRange([filterMetadata?.minPrice ?? 20000, filterMetadata?.maxPrice ?? 200000])
  }

  const sortedProducts = useMemo(() => {
    const sorted = [...products]
    switch (sortBy) {
      case "price-low-high":
        sorted.sort((a, b) => a.price - b.price)
        break
      case "price-high-low":
        sorted.sort((a, b) => b.price - a.price)
        break
      case "newest":
        sorted.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0))
        break
      case "bestseller":
        sorted.sort((a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0))
        break
    }
    return sorted
  }, [products, sortBy])

  const handleLoadMore = () => {
    fetchProducts(false)
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <span>Inicio</span>
          <span>/</span>
          <span className="text-foreground">Colecciones</span>
        </nav>

        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Todas las <span className="font-serif italic text-accent">Colecciones</span>
          </h1>
          <p className="text-xl text-muted-foreground">
            Descubre nuestra colección completa de gorras premium diseñadas para cada estilo
          </p>
        </div>

        <div className="flex gap-8">
          <FilterSidebar
            selectedFilters={selectedFilters}
            onFilterChange={handleFilterChange}
            onPriceChange={setPriceRange}
            onClearFilters={handleClearFilters}
            priceRange={priceRange}
            filters={filterData ?? undefined}
            metadata={filterMetadata ?? undefined}
          />

          <div className="flex-1">
            <div className="flex items-center justify-between mb-6 p-4 bg-card/50 rounded-lg border border-border/50">
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">
                  {total} productos encontrados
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

            <ProductGrid products={sortedProducts} loading={loading} error={error} />

            {sortedProducts.length > 0 && !loading && (
              <div className="text-center mt-12">
                <Button variant="outline" size="lg" onClick={handleLoadMore}>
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