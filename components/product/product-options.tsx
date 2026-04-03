"use client"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

interface ColorOption {
  id: string
  name: string
  value: string
  available: boolean
}

interface SizeOption {
  id: string
  name: string
  available: boolean
  price?: number
}

interface ProductOptionsProps {
  colors: ColorOption[]
  sizes: SizeOption[]
  selectedColor: string
  selectedSize: string
  onColorChange: (colorId: string) => void
  onSizeChange: (sizeId: string) => void
}

export function ProductOptions({
  colors,
  sizes,
  selectedColor,
  selectedSize,
  onColorChange,
  onSizeChange,
}: ProductOptionsProps) {
  return (
    <div className="space-y-6">
      {/* Color Selection */}
      {colors.length > 0 && (
        <div className="space-y-3">
          <Label className="text-base font-medium">
            Color:{" "}
            <span className="font-normal text-muted-foreground">
              {colors.find((c) => c.id === selectedColor)?.name || "Selecciona un color"}
            </span>
          </Label>
          <div className="flex flex-wrap gap-3">
            {colors.map((color) => (
              <button
                key={color.id}
                onClick={() => color.available && onColorChange(color.id)}
                disabled={!color.available}
                className={`relative w-12 h-12 rounded-full border-2 transition-all ${
                  selectedColor === color.id ? "border-accent scale-110" : "border-border hover:border-accent/50"
                } ${!color.available ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                style={{ backgroundColor: color.value }}
                title={color.name}
              >
                {selectedColor === color.id && (
                  <Check className="absolute inset-0 m-auto h-5 w-5 text-white drop-shadow-lg" />
                )}
                {!color.available && (
                  <div className="absolute inset-0 bg-muted/80 rounded-full flex items-center justify-center">
                    <div className="w-6 h-0.5 bg-muted-foreground rotate-45" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Size Selection */}
      {sizes.length > 0 && (
        <div className="space-y-3">
          <Label className="text-base font-medium">
            Talla:{" "}
            <span className="font-normal text-muted-foreground">
              {sizes.find((s) => s.id === selectedSize)?.name || "Selecciona una talla"}
            </span>
          </Label>
          <RadioGroup value={selectedSize} onValueChange={onSizeChange}>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {sizes.map((size) => (
                <div key={size.id} className="relative">
                  <RadioGroupItem value={size.id} id={size.id} disabled={!size.available} className="peer sr-only" />
                  <Label
                    htmlFor={size.id}
                    className={`flex items-center justify-center h-12 border-2 rounded-lg cursor-pointer transition-all text-sm font-medium ${
                      selectedSize === size.id
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border hover:border-accent/50"
                    } ${!size.available ? "opacity-50 cursor-not-allowed bg-muted" : ""}`}
                  >
                    {size.name}
                    {size.price && <span className="ml-1 text-xs">(+${size.price.toLocaleString()})</span>}
                  </Label>
                  {!size.available && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-8 h-0.5 bg-muted-foreground rotate-45" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </RadioGroup>
        </div>
      )}

      {/* Size Guide */}
      <Button variant="link" className="p-0 h-auto text-sm text-muted-foreground hover:text-accent">
        Guía de tallas
      </Button>
    </div>
  )
}
