"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header/header"
import { ProductGallery } from "@/components/product/product-gallery"
import { ProductOptions } from "@/components/product/product-options"
import { ProductInfo } from "@/components/product/product-info"
import { ProductQuickAdd } from "@/components/product/product-quick-add"
import { FeaturedProducts } from "@/components/home/featured-products"
import { toastSuccess, toastError, toastWarning } from "@/components/notifications/toast"

// Mock product data - En una aplicación real, esto vendría de una API
const mockProduct = {
  id: "1",
  name: "Snapback Premium Black Edition",
  price: 89900,
  originalPrice: 119900,
  rating: 4.9,
  reviews: 127,
  description:
    "Nuestra gorra snapback premium combina estilo urbano con calidad excepcional. Fabricada con materiales de primera calidad, esta pieza exclusiva está diseñada para quienes buscan destacar con autenticidad. El ajuste perfecto y los detalles cuidadosamente elaborados la convierten en una inversión en estilo que durará años.",
  features: [
    "Visera plana estructurada para máxima durabilidad",
    "Corona de 6 paneles con costuras reforzadas",
    "Cierre snapback ajustable de alta calidad",
    "Bordado premium con hilo resistente al desgaste",
    "Banda interior de sudor absorbente",
    "Etiqueta holográfica de autenticidad",
  ],
  materials: [
    "100% Algodón premium peinado",
    "Visera de polietileno estructurado",
    "Cierre de plástico ABS resistente",
    "Hilo de bordado 100% poliéster",
  ],
  careInstructions: [
    "Lavar a mano con agua fría",
    "Usar detergente suave sin blanqueador",
    "Secar al aire libre, evitar luz solar directa",
    "No planchar directamente sobre el bordado",
    "Guardar en lugar seco y ventilado",
  ],
  isNew: true,
  stock: 15,
  images: [
    {
      id: "1",
      url: "/black-premium-snapback-cap-with-embroidered-logo.jpg",
      alt: "Snapback Premium Black - Vista frontal",
    },
    {
      id: "2",
      url: "/premium-black-snapback-cap-floating-with-dramatic-.jpg",
      alt: "Snapback Premium Black - Vista lateral",
    },
    {
      id: "3",
      url: "/placeholder.svg?key=back-view",
      alt: "Snapback Premium Black - Vista trasera",
    },
    {
      id: "4",
      url: "/placeholder.svg?key=detail-view",
      alt: "Snapback Premium Black - Detalle del bordado",
    },
  ],
  colors: [
    { id: "black", name: "Negro", value: "#000000", available: true },
    { id: "white", name: "Blanco", value: "#FFFFFF", available: true },
    { id: "navy", name: "Azul Marino", value: "#1e3a8a", available: false },
    { id: "gray", name: "Gris", value: "#6b7280", available: true },
  ],
  sizes: [
    { id: "s", name: "S", available: true },
    { id: "m", name: "M", available: true },
    { id: "l", name: "L", available: true },
    { id: "xl", name: "XL", available: false },
    { id: "adjustable", name: "Ajustable", available: true },
  ],
}

export default function ProductPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [selectedColor, setSelectedColor] = useState("")
  const [selectedSize, setSelectedSize] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)

  const handleAddToCart = async () => {
    if (mockProduct.colors.length > 0 && !selectedColor) {
      setIsQuickAddOpen(true)
      toastWarning("Selecciona una opción", "Por favor selecciona el color del producto")
      return
    }
    if (mockProduct.sizes.length > 0 && !selectedSize) {
      setIsQuickAddOpen(true)
      toastWarning("Selecciona una opción", "Por favor selecciona la talla del producto")
      return
    }

    try {
      const { addToCart } = await import("@/app/actions/cart")
      await addToCart({
        productId: mockProduct.id,
        name: mockProduct.name,
        price: mockProduct.price,
        originalPrice: mockProduct.originalPrice,
        image: mockProduct.images[0]?.url || "",
        selectedColor: selectedColor || "default",
        selectedSize: selectedSize || "default",
        quantity,
        stock: mockProduct.stock,
      })
      toastSuccess(
        "Producto agregado",
        `${mockProduct.name} (${selectedColor || "default"} - ${selectedSize || "default"}) se agregó al carrito`,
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
    console.log("Agregando a favoritos:", mockProduct.id)
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <span>Inicio</span>
          <span>/</span>
          <span>Colecciones</span>
          <span>/</span>
          <span>Snapback</span>
          <span>/</span>
          <span className="text-foreground">{mockProduct.name}</span>
        </nav>

        {/* Product Details */}
        <div className="grid lg:grid-cols-2 gap-12 mb-20">
          {/* Product Gallery */}
          <div>
            <ProductGallery images={mockProduct.images} productName={mockProduct.name} />
          </div>

          {/* Product Information */}
          <div className="space-y-8">
            <ProductInfo
              product={mockProduct}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              quantity={quantity}
              onQuantityChange={setQuantity}
              onAddToCart={handleAddToCart}
              onAddToWishlist={handleAddToWishlist}
            />

            <ProductOptions
              colors={mockProduct.colors}
              sizes={mockProduct.sizes}
              selectedColor={selectedColor}
              selectedSize={selectedSize}
              onColorChange={setSelectedColor}
              onSizeChange={setSelectedSize}
            />
          </div>
        </div>

        <ProductQuickAdd
          product={{
            id: mockProduct.id,
            name: mockProduct.name,
            price: mockProduct.price,
            originalPrice: mockProduct.originalPrice,
            stock: mockProduct.stock,
            images: mockProduct.images,
            colors: mockProduct.colors,
            sizes: mockProduct.sizes,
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
