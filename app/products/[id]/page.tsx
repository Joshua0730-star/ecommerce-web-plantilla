import { notFound } from "next/navigation"
import { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { prisma } from "@/lib/prisma"
import { Header } from "@/components/header/header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ProductQuickAdd } from "@/components/product/product-quick-add"
import { formatPriceCOP } from "@/lib/utils/price"
import { getSupabaseImageUrl } from "@/lib/image-utils"
import { ArrowLeft, ShoppingBag, Heart, Star } from "lucide-react"

export const revalidate = 300

interface Props {
  params: Promise<{ id: string }>
}

async function getProduct(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
      isActive: true,
    },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      inventory: true,
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { user: { select: { name: true } } },
      },
      _count: { select: { reviews: true } },
    },
  })

  return product
}

async function getReviewsStats(productId: string) {
  const stats = await prisma.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: { id: true },
  })
  return stats
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)

  if (!product) {
    return { title: "Producto no encontrado - CAP-BROS" }
  }

  return {
    title: `${product.name} - CAP-BROS`,
    description: product.description || `Compra ${product.name} en CAP-BROS`,
    openGraph: {
      title: product.name,
      description: product.description || "",
      images: product.images[0]?.url ? [getSupabaseImageUrl(product.images[0].url)] : [],
    },
  }
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params
  const product = await getProduct(id)

  if (!product) {
    notFound()
  }

  const reviewsStats = await getReviewsStats(product.id)
  const mainImage = getSupabaseImageUrl(product.images[0]?.url) || "/placeholder.svg"
  const stock = (product.inventory?.quantity || 0) - (product.inventory?.reserved || 0)
  const hasDiscount = product.originalPrice && product.originalPrice > product.price
  const discountPercent = hasDiscount
    ? Math.round(((Number(product.originalPrice) - Number(product.price)) / Number(product.originalPrice)) * 100)
    : 0

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground transition-colors">Inicio</Link>
          <span>/</span>
          <Link href="/collections" className="hover:text-foreground transition-colors">Colecciones</Link>
          {product.category && (
            <>
              <span>/</span>
              <Link href={`/collections?category=${product.category.toLowerCase()}`} className="hover:text-foreground transition-colors">
                {product.category}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-12 mb-20">
          <div className="space-y-4">
            <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              {mainImage ? (
                <Image
                  src={mainImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = "none"
                    target.parentElement!.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-muted"><span class="text-muted-foreground">Imagen no disponible</span></div>'
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-muted-foreground">Sin imagen</span>
                </div>
              )}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {product.isNew && (
                  <Badge variant="default" className="bg-accent text-accent-foreground">
                    Nuevo
                  </Badge>
                )}
                {product.isLimited && <Badge variant="destructive">Limitado</Badge>}
                {product.isBestseller && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Star className="h-3 w-3" /> Bestseller
                  </Badge>
                )}
              </div>
              {hasDiscount && (
                <div className="absolute top-4 right-4">
                  <Badge variant="destructive" className="text-lg px-3 py-1">
                    -{discountPercent}%
                  </Badge>
                </div>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {product.images.map((image, idx) => (
                  <div
                    key={image.id}
                    className="relative aspect-square overflow-hidden rounded-lg bg-muted border-2 border-transparent hover:border-accent transition-colors cursor-pointer"
                  >
                    <Image
                      src={getSupabaseImageUrl(image.url)}
                      alt={image.alt || `${product.name} - ${idx + 1}`}
                      fill
                      sizes="(max-width: 1024px) 25vw, 12.5vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-8">
            <div>
              <div className="text-sm text-muted-foreground uppercase tracking-wide mb-2">
                {product.category || "CAP-BROS"}
              </div>
              <h1 className="text-4xl font-bold tracking-tight mb-4">{product.name}</h1>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(reviewsStats._avg.rating || 0)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted"
                      }`}
                    />
                  ))}
                  <span className="text-sm text-muted-foreground ml-2">
                    ({reviewsStats._count.id} reseñas)
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline gap-4">
                <span className="text-4xl font-bold">{formatPriceCOP(Number(product.price))}</span>
                {hasDiscount && (
                  <span className="text-xl text-muted-foreground line-through">
                    {formatPriceCOP(Number(product.originalPrice))}
                  </span>
                )}
              </div>
              {product.originalPrice && product.originalPrice > product.price && (
                <p className="text-sm text-green-600 font-medium">
                  Ahorras {formatPriceCOP(Number(product.originalPrice) - Number(product.price))}
                </p>
              )}
            </div>

            <Separator />

            {product.description && (
              <div>
                <h3 className="font-semibold mb-2">Descripción</h3>
                <p className="text-muted-foreground leading-relaxed">{product.description}</p>
              </div>
            )}

            {product.features && product.features.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Características</h3>
                <ul className="space-y-2">
                  {product.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-muted-foreground">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.colors && product.colors.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Colores disponibles</h3>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <Badge key={color} variant="outline" className="px-3 py-1">
                      {color}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {product.sizes && product.sizes.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Tallas disponibles</h3>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <Badge key={size} variant="outline" className="px-3 py-1">
                      {size}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className={`text-sm font-medium ${stock > 0 ? "text-green-600" : "text-red-600"}`}>
                  {stock > 0 ? `${stock} disponibles` : "Agotado"}
                </span>
                <span className="text-sm text-muted-foreground">SKU: {product.sku}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <ProductQuickAdd
                product={{
                  id: product.id,
                  name: product.name,
                  price: Number(product.price),
                  originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
                  stock,
                  image: mainImage,
                  colors: product.colors.map((c) => ({ id: c, name: c, value: c, available: true })),
                  sizes: product.sizes.map((s) => ({ id: s, name: s, available: true })),
                }}
              >
                <Button size="lg" className="flex-1">
                  <ShoppingBag className="h-5 w-5 mr-2" />
                  Agregar al carrito
                </Button>
              </ProductQuickAdd>

              <Button variant="outline" size="lg">
                <Heart className="h-5 w-5 mr-2" />
                Agregar a favoritos
              </Button>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Envío:</span>
                <span>Gratis en pedidos mayores a $50,000</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Entrega:</span>
                <span>24-48 horas en Bogotá</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Devoluciones:</span>
                <span>30 días de garantía</span>
              </div>
            </div>
          </div>
        </div>

        {product.reviews.length > 0 && (
          <div className="border-t pt-12">
            <h2 className="text-2xl font-bold mb-8">Reseñas de clientes</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {product.reviews.map((review) => (
                <div key={review.id} className="bg-card rounded-lg p-6 border">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                        {review.user?.name?.[0] || "A"}
                      </div>
                      <div>
                        <p className="font-medium">{review.user?.name || "Anónimo"}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString("es-CO")}
                        </p>
                      </div>
                    </div>
                    <div className="flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-muted"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && <p className="text-muted-foreground">{review.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}