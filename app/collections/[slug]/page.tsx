"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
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

type ProductsResponse = {
  products: Product[]
  total: number
}

type FiltersResponse = {
  filters: FilterSectionData
  metadata: { minPrice: number; maxPrice: number; totalProducts: number }
}

const categorySlugToName: Record<string, string> = {
  "snapback": "Snapback",
  "dad-hat": "Dad Hat",
  "trucker": "Trucker",
  "fitted": "Fitted",
  "bucket-hat": "Bucket Hat",
  "beanie": "Beanie",
  "5-panel": "5 Panel",
  "camp": "Camp",
}

const categoryNameDisplay: Record<string, { title: string; subtitle: string }> = {
  "Snapback": { title: "Snapback", subtitle: "Estilo urbano icónico" },
  "Dad Hat": { title: "Dad Hat", subtitle: "Comodidad casual" },
  "Trucker": { title: "Trucker", subtitle: "Estilo vintage americano" },
  "Fitted": { title: "Fitted", subtitle: "Ajuste fijo y sleek" },
  "Bucket Hat": { title: "Bucket Hat", subtitle: "Protección solar" },
  "Beanie": { title: "Beanie", subtitle: "Estilo knitted" },
  "5 Panel": { title: "5 Panel", subtitle: "Diseño clásico" },
  "Camp": { title: "Camp", subtitle: "Estilo militar urbano" },
}

export default function CollectionPage() {
  const params = useParams()
  const slug = params.slug as string
  const categoryName = categorySlugToName[slug] || slug
  const displayInfo = categoryNameDisplay[categoryName] || { title: categoryName, subtitle: "" }

  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [priceRange, setPriceRange] = useState<[number, number]>([40000, 150000])
  const [sortBy, setSortBy] = useState<SortOption>("featured")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [offset, setOffset] = useState(0)
  const [filterData, setFilterData] = useState<FiltersResponse["filters"] | null>(null)
  const [filterMetadata, setFilterMetadata] = useState<FiltersResponse["metadata"] | null>(null)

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
        console.error("Failed to load filters:", err)
      }
    }
    loadFilters()
  }, [])

  useEffect(() => {
    setOffset(0)
    setProducts([])
    loadProducts(0, {})
  }, [slug])

  useEffect(() => {
    loadProducts(0, selectedFilters)
    setOffset(0)
  }, [sortBy, priceRange])

  const loadProducts = async (newOffset: number, filters: Record<string, string[]>) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      params.set("limit", String(limit))
      params.set("offset", String(newOffset))
      params.set("category", categoryName)
      params.set("sort", sortBy)
      params.set("minPrice", String(priceRange[0]))
      params.set("maxPrice", String(priceRange[1]))

      Object.entries(filters).forEach(([key, values]) => {
        if (values.length > 0) {
          params.set(key, values.join(","))
        }
      })

      const res = await fetch(`/api/products?${params}`, { cache: "no-store" })
      const data: ProductsResponse = await res.json()

      if (res.ok) {
        if (newOffset === 0) {
          setProducts(data.products)
        } else {
          setProducts((prev) => [...prev, ...data.products])
        }
        setTotal(data.total)
      } else {
        setError("Failed to load products")
      }
    } catch (err) {
      setError("Failed to load products")
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = useCallback((newFilters: Record<string, string[]>) => {
    setSelectedFilters(newFilters)
    setOffset(0)
    loadProducts(0, newFilters)
  }, [categoryName, sortBy, priceRange])

  const handleLoadMore = () => {
    const newOffset = offset + limit
    setOffset(newOffset)
    loadProducts(newOffset, selectedFilters)
  }

  const sorted = useMemo(() => {
    const sortedProducts = [...products]
    switch (sortBy) {
      case "newest":
        return sortedProducts
      case "price-low":
        return sortedProducts.sort((a, b) => a.price - b.price)
      case "price-high":
        return sortedProducts.sort((a, b) => b.price - a.price)
      case "bestselling":
        return sortedProducts.filter((p) => p.isBestseller)
      default:
        return sortedProducts
    }
  }, [products, sortBy])

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground">Inicio</Link>
          <span>/</span>
          <Link href="/collections" className="hover:text-foreground">Colecciones</Link>
          <span>/</span>
          <span className="text-foreground">{displayInfo.title}</span>
        </nav>

        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            {displayInfo.title} <span className="font-serif italic text-accent"></span>
          </h1>
          <p className="text-muted-foreground">{displayInfo.subtitle}</p>
        </div>

        <div className="grid lg:grid-cols-[280px_1fr] gap-8">
          <div className="hidden lg:block">
            {filterData && filterMetadata && (
              <FilterSidebar
                filters={filterData}
                metadata={filterMetadata}
                selectedFilters={selectedFilters}
                priceRange={priceRange}
                onFilterChange={handleFilterChange}
                onPriceChange={setPriceRange}
              />
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-muted-foreground">
                {total} {total === 1 ? "producto" : "productos"}
              </p>
              <div className="flex items-center gap-4">
                <div className="lg:hidden">
                  {filterData && filterMetadata && (
                    <FilterSidebar
                      filters={filterData}
                      metadata={filterMetadata}
                      selectedFilters={selectedFilters}
                      priceRange={priceRange}
                      onFilterChange={handleFilterChange}
                      onPriceChange={setPriceRange}
                    />
                  )}
                </div>
                <SortDropdown value={sortBy} onChange={setSortBy} />
                <div className="hidden sm:flex border rounded-md">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setViewMode("grid")}
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setViewMode("list")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {loading && products.length === 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <div className="aspect-[4/5] bg-muted animate-pulse rounded-lg" />
                    <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                    <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-destructive">{error}</p>
              </div>
            ) : sorted.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No se encontraron productos</p>
                <Button variant="outline" onClick={() => {
                  setSelectedFilters({})
                  setPriceRange([40000, 150000])
                  setSortBy("featured")
                  setOffset(0)
                  loadProducts(0, {})
                }}>
                  Limpiar filtros
                </Button>
              </div>
            ) : (
              <>
                <ProductGrid products={sorted} viewMode={viewMode} />
                {products.length < total && (
                  <div className="mt-8 text-center">
                    <Button variant="outline" onClick={handleLoadMore} disabled={loading}>
                      {loading ? "Cargando..." : "Cargar más"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}