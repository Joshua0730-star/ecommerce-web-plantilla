"use client"

import Link from "next/link"
import Image from "next/image"
import { Heart, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useWishlist } from "@/contexts/app-context"
import { getSupabaseImageUrl } from "@/lib/image-utils"
import { getMainImageUrl } from "@/lib/utils/image"
import { addToCart as addToCartService } from "@/app/actions/cart"
import { toastSuccess, toastError } from "@/components/notifications/toast"

export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useWishlist()

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price)
  }

  const handleAddToCart = async (product: any) => {
    try {
      const color = product.colors[0] || "default"
      const size = product.sizes[0] || "default"
      const imageUrl = getMainImageUrl(product.images) || product.image || ""
      
      await addToCartService({
        productId: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: imageUrl,
        selectedColor: color,
        selectedSize: size,
        quantity: 1,
        stock: product.stock,
      })
      
      toastSuccess("Producto agregado", `${product.name} se agregó al carrito`)
      window.dispatchEvent(new Event("cart-updated"))
    } catch (error) {
      console.error("Error adding to cart:", error)
      toastError("Error al agregar", "No se pudo agregar el producto al carrito")
    }
  }

  if (wishlist.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-20">
          <div className="text-center space-y-6">
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto">
              <Heart className="h-12 w-12 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold mb-2">Tu lista de deseos está vacía</h1>
              <p className="text-muted-foreground">
                Guarda tus productos favoritos aquí para encontrarlos fácilmente más tarde.
              </p>
            </div>
            <Button asChild size="lg">
              <Link href="/collections">Explorar productos</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Lista de <span className="font-serif italic text-accent">deseos</span>
          </h1>
          <p className="text-muted-foreground">
            {wishlist.length} {wishlist.length === 1 ? "producto guardado" : "productos guardados"}
          </p>
        </div>

        {/* Products Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {wishlist.map((product) => (
            <Card key={product.id} className="group hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <div className="relative">
                  {product.image || getMainImageUrl(product.images) ? (
                    <Image
                      src={getSupabaseImageUrl(product.image || getMainImageUrl(product.images)!)}
                      alt={product.name}
                      fill
                      className="object-cover rounded-t-lg"
                    />
                  ) : (
                    <div className="w-full h-64 bg-muted flex items-center justify-center rounded-t-lg">
                      <span className="text-muted-foreground">Sin imagen</span>
                    </div>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-3 right-3 h-8 w-8 p-0 bg-background/80 hover:bg-background"
                    onClick={() => toggleWishlist(product)}
                  >
                    <Heart className="h-4 w-4 fill-current text-red-500" />
                  </Button>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-medium line-clamp-2">{product.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-bold">{formatPrice(product.price)}</span>
                      {product.originalPrice && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatPrice(product.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => handleAddToCart(product)}>
                      <ShoppingBag className="h-4 w-4 mr-2" />
                      Agregar
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/products/${product.slug || product.id}`}>Ver</Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
