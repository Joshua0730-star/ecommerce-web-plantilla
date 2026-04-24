"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header/header"
import { ProductGallery } from "@/components/product/product-gallery"
import { ProductOptions } from "@/components/product/product-options"
import { ProductInfo } from "@/components/product/product-info"
import { ProductQuickAdd } from "@/components/product/product-quick-add"
import { FeaturedProducts } from "@/components/home/featured-products"
import { toastSuccess, toastError, toastWarning } from "@/components/notifications/toast"

type Product = {
  id: string
  sku: string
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
  features: string[]
  careInstructions: string[]
  isNew: boolean
  isLimited: boolean
  isBestseller: boolean
  stock: number
  images: { id: string; url: string; alt: string | null; sortOrder: number }[]
  reviews: { id: string; rating: number; comment: string | null; authorName: string; createdAt: string }[]
  reviewsSummary: { averageRating: number; totalReviews: number }
}

export default function ProductPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedColor, setSelectedColor] = useState("")
  const [selectedSize, setSelectedSize] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      setError(null)

      try {
        const res = await fetch(`/api/products/${params.id}`)
        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.error || "Product not found")
        }

        setProduct(data)
      } catch (err: any) {
        setError(err.message || "Error loading product")
      } finally {
        setLoading(false)
      }
    }

    if (params.id) {
      fetchProduct()
    }
  }, [params.id])

  const handleAddToCart = async () => {
    if (!product) return

    if (product.colors.length > 0 && !selectedColor) {
      setIsQuickAddOpen(true)
      toastWarning("Selecciona una opción", "Por favor selecciona el color del producto")
      return
    }
    if (product.sizes.length > 0 && !selectedSize) {
      setIsQuickAddOpen(true)
      toastWarning("Selecciona una opción", "Por favor selecciona la talla del producto")
      return
    }

    try {
      const { addToCart } = await import("@/app/actions/cart")
      await addToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.images[0]?.url || "",
        selectedColor: selectedColor || "default",
        selectedSize: selectedSize || "default",
        quantity,
        stock: product.stock,
      })
      toastSuccess(
        "Producto agregado",
        `${product.name} (${selectedColor || "default"} - ${selectedSize || "default"}) se agregó al carrito`,
      )
    } catch (error) {
      console.error("Error adding to cart:", error)
      toastError("Error al agregar", "No se pudo agregar el producto al carrito. Intenta de nuevo.")
    }
  }

  const handleQuickAddAdded = () => {
    router.refresh()
  }

  const handleAddToWishlist = () => {
    if (!product) return
    console.log("Agregando a favoritos:", product.id)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="aspect-square bg-muted animate-pulse rounded-lg" />
            <div className="space-y-4">
              <div className="h-8 bg-muted animate-pulse rounded w-3/4" />
              <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
              <div className="h-20 bg-muted animate-pulse rounded" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-20">
            <h1 className="text-2xl font-bold mb-4">Producto no encontrado</h1>
            <p className="text-muted-foreground mb-6">{error || "El producto que buscas no existe"}</p>
            <button onClick={() => router.push("/collections")} className="text-accent hover:underline">
              Ver colecciones
            </button>
          </div>
        </div>
      </div>
    )
  }

  const colorOptions = product.colors.map((c, i) => ({
    id: c,
    name: c,
    value: c,
    available: true,
  }))

  const sizeOptions = product.sizes.map((s) => ({
    id: s,
    name: s,
    available: true,
  }))

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <span>Inicio</span>
          <span>/</span>
          <span>Colecciones</span>
          {product.category && (
            <>
              <span>/</span>
              <span>{product.category}</span>
            </>
          )}
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-12 mb-20">
          <div>
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          <div className="space-y-8">
            <ProductInfo
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
                originalPrice: product.originalPrice,
                description: product.description,
                features: product.features,
                careInstructions: product.careInstructions,
                isNew: product.isNew,
                stock: product.stock,
                images: product.images,
              }}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              quantity={quantity}
              onQuantityChange={setQuantity}
              onAddToCart={handleAddToCart}
              onAddToWishlist={handleAddToWishlist}
            />

            <ProductOptions
              colors={colorOptions}
              sizes={sizeOptions}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              onColorChange={setSelectedColor}
              onSizeChange={setSelectedSize}
            />
          </div>
        </div>

        <ProductQuickAdd
          product={{
            id: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            stock: product.stock,
            images: product.images,
            colors: colorOptions,
            sizes: sizeOptions,
          }}
          initialColor={selectedColor}
          initialSize={selectedSize}
          initialQuantity={quantity}
          open={isQuickAddOpen}
          onOpenChange={setIsQuickAddOpen}
          onAdded={handleQuickAddAdded}
        />
      </div>
    </div>
  )
}