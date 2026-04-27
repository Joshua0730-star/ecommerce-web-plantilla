"use client"

import { useState } from "react"
import { ChevronDown, X, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet"

export interface FilterOption {
  id: string
  label: string
  count: number
}

export interface FilterSectionData {
  title: string
  options: FilterOption[]
}

interface FilterSidebarProps {
  selectedFilters: Record<string, string[]>
  onFilterChange: (sectionId: string, optionId: string, checked: boolean) => void
  onPriceChange: (range: [number, number]) => void
  onClearFilters: () => void
  priceRange: [number, number]
  filters?: {
    category?: FilterSectionData
    collection?: FilterSectionData
    color?: FilterSectionData
    size?: FilterSectionData
  }
  metadata?: {
    minPrice: number
    maxPrice: number
  }
}

const defaultFilterSections = [
  {
    id: "category",
    title: "Categoría",
    options: [
      { id: "snapback", label: "Snapback", count: 0 },
      { id: "dad-hat", label: "Dad Hat", count: 0 },
    ],
  },
  {
    id: "color",
    title: "Color",
    options: [
      { id: "black", label: "Negro", count: 0 },
      { id: "white", label: "Blanco", count: 0 },
    ],
  },
  {
    id: "size",
    title: "Talla",
    options: [
      { id: "s", label: "S", count: 0 },
      { id: "m", label: "M", count: 0 },
    ],
  },
  {
    id: "collection",
    title: "Colección",
    options: [
      { id: "isNew", label: "Nuevo", count: 0 },
      { id: "isBestseller", label: "Bestseller", count: 0 },
      { id: "isLimited", label: "Edición Limitada", count: 0 },
    ],
  },
]

function getFilterSections(
  filters?: FilterSidebarProps["filters"]
) {
  if (!filters) return defaultFilterSections

  const sections = []

  if (filters.category?.options.length) {
    sections.push({ id: "category", ...filters.category })
  }

  if (filters.collection?.options.length) {
    sections.push({ id: "collection", ...filters.collection })
  }

  if (filters.color?.options.length) {
    sections.push({ id: "color", ...filters.color })
  }

  if (filters.size?.options.length) {
    sections.push({ id: "size", ...filters.size })
  }

  return sections.length > 0 ? sections : defaultFilterSections
}

function FilterContent({
  selectedFilters,
  onFilterChange,
  onPriceChange,
  onClearFilters,
  priceRange,
  filters,
  metadata,
}: FilterSidebarProps) {
  const [openSections, setOpenSections] = useState<string[]>(["category", "collection"])

  const sections = getFilterSections(filters)
  const maxPrice = metadata?.maxPrice ?? 200000
  const minPrice = metadata?.minPrice ?? 20000

  const toggleSection = (sectionId: string) => {
    setOpenSections((prev) => (prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId]))
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const getActiveFiltersCount = () => {
    return Object.values(selectedFilters).reduce((total, filters) => total + filters.length, 0)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Filtros</h3>
        {getActiveFiltersCount() > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            <X className="h-4 w-4 mr-1" />
            Limpiar ({getActiveFiltersCount()})
          </Button>
        )}
      </div>

      {getActiveFiltersCount() > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-medium">Filtros activos:</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(selectedFilters).map(([sectionId, filters]) =>
              filters.map((filterId) => {
                const section = sections.find((s) => s.id === sectionId)
                const option = section?.options.find((o) => o.id === filterId)
                return (
                  <Badge key={`${sectionId}-${filterId}`} variant="secondary" className="text-xs">
                    {option?.label}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                      onClick={() => onFilterChange(sectionId, filterId, false)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                )
              }),
            )}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h4 className="font-medium">Rango de precio</h4>
        <div className="px-2">
          <Slider
            value={priceRange}
            onValueChange={(val) => onPriceChange(val as [number, number])}
            max={maxPrice}
            min={minPrice}
            step={5000}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-muted-foreground mt-2">
            <span>{formatPrice(priceRange[0])}</span>
            <span>{formatPrice(priceRange[1])}</span>
          </div>
        </div>
      </div>

      {sections.map((section) => (
        <Collapsible
          key={section.id}
          open={openSections.includes(section.id)}
          onOpenChange={() => toggleSection(section.id)}
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full p-2 hover:bg-muted/50 rounded-lg transition-colors">
            <h4 className="font-medium">{section.title}</h4>
            <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-3 mt-3">
            {section.options.map((option) => (
              <div key={option.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`${section.id}-${option.id}`}
                  checked={selectedFilters[section.id]?.includes(option.id) || false}
                  onCheckedChange={(checked) => onFilterChange(section.id, option.id, checked as boolean)}
                />
                <Label
                  htmlFor={`${section.id}-${option.id}`}
                  className="flex-1 text-sm cursor-pointer flex items-center justify-between"
                >
                  <span>{option.label}</span>
                  <span className="text-muted-foreground">({option.count})</span>
                </Label>
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  )
}

export function FilterSidebar(props: FilterSidebarProps) {
  return (
    <>
      <div className="hidden lg:block w-80 border-r border-border bg-card/50 p-6">
        <FilterContent {...props} />
      </div>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="lg:hidden bg-transparent">
            <Filter className="h-4 w-4 mr-2" />
            Filtros
            {Object.values(props.selectedFilters).reduce((total, filters) => total + filters.length, 0) > 0 && (
              <Badge variant="secondary" className="ml-2 h-5 w-5 p-0 text-xs">
                {Object.values(props.selectedFilters).reduce((total, filters) => total + filters.length, 0)}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80 p-0">
          <SheetHeader className="p-6 border-b border-border">
            <SheetTitle>Filtros</SheetTitle>
          </SheetHeader>
          <div className="p-6 overflow-y-auto">
            <FilterContent {...props} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}