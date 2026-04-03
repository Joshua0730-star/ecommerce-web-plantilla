"use client"

import { ChevronDown } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"

export type SortOption = "featured" | "price-low-high" | "price-high-low" | "newest" | "rating" | "bestseller"

interface SortDropdownProps {
  value: SortOption
  onChange: (value: SortOption) => void
}

const sortOptions = [
  { value: "featured" as SortOption, label: "Destacados" },
  { value: "price-low-high" as SortOption, label: "Precio: Menor a Mayor" },
  { value: "price-high-low" as SortOption, label: "Precio: Mayor a Menor" },
  { value: "newest" as SortOption, label: "Más Recientes" },
  { value: "rating" as SortOption, label: "Mejor Valorados" },
  { value: "bestseller" as SortOption, label: "Más Vendidos" },
]

export function SortDropdown({ value, onChange }: SortDropdownProps) {
  const currentOption = sortOptions.find((option) => option.value === value)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="min-w-[180px] justify-between bg-transparent">
          <span>Ordenar: {currentOption?.label}</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px]">
        {sortOptions.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => onChange(option.value)}
            className={value === option.value ? "bg-accent text-accent-foreground" : ""}
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
