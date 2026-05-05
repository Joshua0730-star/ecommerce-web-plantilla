"use client"

import { useComparison } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { X, Star } from "lucide-react"
import Image from "next/image"
import { getSupabaseImageUrl } from "@/lib/image-utils"

export function ProductComparison() {
  const { comparison, removeFromComparison, clearComparison } = useComparison()

  if (comparison.length === 0) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg z-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">Comparar Productos ({comparison.length})</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={clearComparison}>
              Limpiar Todo
            </Button>
            <Button size="sm" disabled={comparison.length < 2}>
              Comparar
            </Button>
          </div>
        </div>

        <div className="flex gap-4 overflow-x-auto">
          {comparison.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-48 bg-neutral-50 rounded-lg p-3 relative">
              <button
                onClick={() => removeFromComparison(product.id)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
              >
                <X size={12} />
              </button>

              <div className="aspect-square relative mb-3 rounded-md overflow-hidden bg-white">
                <Image src={getSupabaseImageUrl(product.image)} alt={product.name} fill className="object-cover" />
              </div>

              <h4 className="font-medium text-sm mb-2 line-clamp-2">{product.name}</h4>

              <div className="flex items-center gap-1 mb-2">
                <Star size={12} className="fill-yellow-400 text-yellow-400" />
                <span className="text-xs">{product.rating}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">${product.price}</span>
                {product.originalPrice && (
                  <span className="text-xs text-neutral-500 line-through">${product.originalPrice}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
