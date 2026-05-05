export interface ColorOption {
  name: string
  hex: string
}

export const PRODUCT_COLORS: ColorOption[] = [
  { name: "Negro", hex: "#1a1a1a" },
  { name: "Blanco", hex: "#ffffff" },
  { name: "Gris", hex: "#6b7280" },
  { name: "Azul", hex: "#3b82f6" },
  { name: "Rojo", hex: "#ef4444" },
  { name: "Verde", hex: "#22c55e" },
  { name: "Amarillo", hex: "#eab308" },
  { name: "Naranja", hex: "#f97316" },
  { name: "Morado", hex: "#a855f7" },
  { name: "Rosa", hex: "#ec4899" },
  { name: "Beige", hex: "#d4c4a8" },
  { name: "Café", hex: "#8b4513" },
  { name: "Navy", hex: "#1e3a5f" },
  { name: "Turquesa", hex: "#40e0d0" },
  { name: "Burgundy", hex: "#800020" },
]

export function getColorHex(colorName: string): string {
  const color = PRODUCT_COLORS.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  )
  return color?.hex || "#cccccc"
}