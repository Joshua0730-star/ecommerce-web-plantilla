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

interface FilterOption {
  id: string
  label: string
  count: number
}

interface FilterSection {
  id: string
  title: string
  options: FilterOption[]
}

const filterSections: FilterSection[] = [
  {
    id: "category",
    title: "Categoría",
    options: [
      { id: "snapback", label: "Snapback", count: 45 },
      { id: "dad-hat", label: "Dad Hat", count: 32 },
      { id: "trucker", label: "Trucker", count: 28 },
      { id: "bucket", label: "Bucket Hat", count: 18 },
      { id: "fitted", label: "Fitted", count: 24 },
      { id: "beanie", label: "Beanie", count: 15 },
    ],
  },
  {
    id: "color",
    title: "Color",
    options: [
      { id: "black", label: "Negro", count: 67 },
      { id: "white", label: "Blanco", count: 45 },
      { id: "beige", label: "Beige", count: 32 },
      { id: "navy", label: "Azul Marino", count: 28 },
      { id: "gray", label: "Gris", count: 24 },
      { id: "brown", label: "Marrón", count: 18 },
    ],
  },
  {
    id: "size",
    title: "Talla",
    options: [
      { id: "xs", label: "XS", count: 12 },
      { id: "s", label: "S", count: 34 },
      { id: "m", label: "M", count: 56 },
      { id: "l", label: "L", count: 45 },
      { id: "xl", label: "XL", count: 23 },
      { id: "adjustable", label: "Ajustable", count: 89 },
    ],
  },
  {
    id: "brand",
    title: "Colección",
    options: [
      { id: "premium", label: "Premium", count: 34 },
      { id: "classic", label: "Classic", count: 45 },
      { id: "limited", label: "Edición Limitada", count: 12 },
      { id: "vintage", label: "Vintage", count: 28 },
      { id: "streetwear", label: "Streetwear", count: 23 },
    ],
  },
]

interface FilterSidebarProps {
  selectedFilters: Record<string, string[]>
  onFilterChange: (sectionId: string, optionId: string, checked: boolean) => void
  onPriceChange: (range: [number, number]) => void
  onClearFilters: () => void
  priceRange: [number, number]
}

function FilterContent({
  selectedFilters,
  onFilterChange,
  onPriceChange,
  onClearFilters,
  priceRange,
}: FilterSidebarProps) {
  const [openSections, setOpenSections] = useState<string[]>(["category", "color"])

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
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Filtros</h3>
        {getActiveFiltersCount() > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            <X className="h-4 w-4 mr-1" />
            Limpiar ({getActiveFiltersCount()})
          </Button>
        )}
      </div>

      {/* Active Filters */}
      {getActiveFiltersCount() > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-medium">Filtros activos:</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(selectedFilters).map(([sectionId, filters]) =>
              filters.map((filterId) => {
                const section = filterSections.find((s) => s.id === sectionId)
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

      {/* Price Range */}
      <div className="space-y-4">
        <h4 className="font-medium">Rango de precio</h4>
        <div className="px-2">
          <Slider
            value={priceRange}
            onValueChange={onPriceChange}
            max={200000}
            min={20000}
            step={5000}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-muted-foreground mt-2">
            <span>{formatPrice(priceRange[0])}</span>
            <span>{formatPrice(priceRange[1])}</span>
          </div>
        </div>
      </div>

      {/* Filter Sections */}
      {filterSections.map((section) => (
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
      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-80 border-r border-border bg-card/50 p-6">
        <FilterContent {...props} />
      </div>

      {/* Mobile Filter Sheet */}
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
