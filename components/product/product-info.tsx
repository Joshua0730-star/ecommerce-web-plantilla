"use client"

import { Label } from "@/components/ui/label"

import { useState } from "react"
import { Star, Heart, Share2, ShoppingBag, Minus, Plus, Truck, Shield, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ProductInfoProps {
  product: {
    id: string
    name: string
    price: number
    originalPrice?: number
    rating: number
    reviews: number
    description: string
    features: string[]
    materials: string[]
    careInstructions: string[]
    isNew?: boolean
    isLimited?: boolean
    stock: number
  }
  selectedColor: string
  selectedSize: string
  quantity: number
  onQuantityChange: (quantity: number) => void
  onAddToCart: () => void
  onAddToWishlist: () => void
}

export function ProductInfo({
  product,
  selectedColor,
  selectedSize,
  quantity,
  onQuantityChange,
  onAddToCart,
  onAddToWishlist,
}: ProductInfoProps) {
  const [isWishlisted, setIsWishlisted] = useState(false)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const getDiscountPercentage = () => {
    if (!product.originalPrice) return 0
    return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
  }

  const handleWishlist = () => {
    setIsWishlisted(!isWishlisted)
    onAddToWishlist()
  }

  const canAddToCart = selectedColor && selectedSize && product.stock > 0

  return (
    <div className="space-y-6">
      {/* Product Title & Badges */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {product.isNew && (
            <Badge variant="default" className="bg-accent text-accent-foreground">
              Nuevo
            </Badge>
          )}
          {product.isLimited && <Badge variant="destructive">Edición Limitada</Badge>}
          {getDiscountPercentage() > 0 && <Badge variant="secondary">-{getDiscountPercentage()}%</Badge>}
        </div>

        <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>

        {/* Rating */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < Math.floor(product.rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
                }`}
              />
            ))}
            <span className="text-sm font-medium ml-1">{product.rating}</span>
          </div>
          <span className="text-sm text-muted-foreground">({product.reviews} reseñas)</span>
        </div>
      </div>

      {/* Price */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold">{formatPrice(product.price)}</span>
          {product.originalPrice && (
            <span className="text-xl text-muted-foreground line-through">{formatPrice(product.originalPrice)}</span>
          )}
        </div>
        {getDiscountPercentage() > 0 && (
          <p className="text-sm text-green-600">
            Ahorras {formatPrice(product.originalPrice! - product.price)} ({getDiscountPercentage()}% de descuento)
          </p>
        )}
      </div>

      <Separator />

      {/* Stock Status */}
      <div className="space-y-2">
        {product.stock > 0 ? (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full" />
            <span className="text-sm text-green-600 font-medium">En stock ({product.stock} disponibles)</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full" />
            <span className="text-sm text-red-600 font-medium">Agotado</span>
          </div>
        )}
      </div>

      {/* Quantity Selector */}
      <div className="space-y-3">
        <Label className="text-base font-medium">Cantidad</Label>
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-border rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="h-10 w-10 p-0"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-12 text-center font-medium">{quantity}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onQuantityChange(Math.min(product.stock, quantity + 1))}
              disabled={quantity >= product.stock}
              className="h-10 w-10 p-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <span className="text-sm text-muted-foreground">Máximo {product.stock} unidades</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <Button size="lg" className="w-full" onClick={onAddToCart} disabled={!canAddToCart}>
          <ShoppingBag className="h-5 w-5 mr-2" />
          {!canAddToCart ? "Selecciona opciones" : "Agregar al carrito"}
        </Button>

        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="flex-1 bg-transparent" onClick={handleWishlist}>
            <Heart className={`h-5 w-5 mr-2 ${isWishlisted ? "fill-current text-red-500" : ""}`} />
            {isWishlisted ? "En favoritos" : "Agregar a favoritos"}
          </Button>

          <Button variant="outline" size="lg">
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Benefits */}
      <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
        <div className="flex items-center gap-3">
          <Truck className="h-5 w-5 text-accent" />
          <div>
            <div className="font-medium">Envío gratis</div>
            <div className="text-sm text-muted-foreground">En compras superiores a $50.000</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-accent" />
          <div>
            <div className="font-medium">Garantía de calidad</div>
            <div className="text-sm text-muted-foreground">30 días de garantía</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <RotateCcw className="h-5 w-5 text-accent" />
          <div>
            <div className="font-medium">Devoluciones fáciles</div>
            <div className="text-sm text-muted-foreground">15 días para cambios</div>
          </div>
        </div>
      </div>

      {/* Product Details Tabs */}
      <Tabs defaultValue="description" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="description">Descripción</TabsTrigger>
          <TabsTrigger value="features">Características</TabsTrigger>
          <TabsTrigger value="care">Cuidados</TabsTrigger>
        </TabsList>

        <TabsContent value="description" className="space-y-4 mt-6">
          <p className="text-muted-foreground leading-relaxed">{product.description}</p>
        </TabsContent>

        <TabsContent value="features" className="space-y-4 mt-6">
          <ul className="space-y-2">
            {product.features.map((feature, index) => (
              <li key={index} className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
                <span className="text-muted-foreground">{feature}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <h4 className="font-medium mb-3">Materiales:</h4>
            <ul className="space-y-1">
              {product.materials.map((material, index) => (
                <li key={index} className="text-sm text-muted-foreground">
                  • {material}
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="care" className="space-y-4 mt-6">
          <ul className="space-y-2">
            {product.careInstructions.map((instruction, index) => (
              <li key={index} className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
                <span className="text-muted-foreground">{instruction}</span>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  )
}
