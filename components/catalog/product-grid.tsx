"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProductQuickAdd } from "@/components/product/product-quick-add";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { getSupabaseImageUrl } from "@/lib/image-utils";
import { getMainImageUrl } from "@/lib/utils/image";

interface Product {
  id: string;
  name: string;
  slug?: string;
  price: number;
  originalPrice: number | null;
  category: string | null;
  colors: string[];
  sizes: string[];
  isNew?: boolean;
  isLimited?: boolean;
  isBestseller?: boolean;
  stock?: number;
  image?: string;
  images?: { id: string; url: string; alt: string | null; sortOrder: number }[];
}

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  error?: string | null;
}

function ProductCard({ product }: { product: Product }) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getDiscountPercentage = () => {
    if (!product.originalPrice || product.originalPrice <= product.price)
      return 0;
    return Math.round(
      ((product.originalPrice - product.price) / product.originalPrice) * 100,
    );
  };

  const getMainImage = () => {
    const mainUrl = getMainImageUrl(product.images);
    if (mainUrl) {
      return getSupabaseImageUrl(mainUrl);
    }
    if (product.image) {
      return getSupabaseImageUrl(product.image);
    }
    return "/placeholder.svg";
  };

  const mainImage = getMainImage();
  const productStock = product.stock ?? 0;

  return (
    <Card className="group overflow-hidden border-border/50 hover:border-accent/50 transition-all duration-300 hover-lift">
      <CardContent className="p-0 relative">
        <Link href={`/products/${product.slug || product.id}`}>
          <div className="relative aspect-square overflow-hidden">
            <Image
              src={mainImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              quality={85}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
        </Link>

        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {product.isNew && (
            <Badge
              variant="default"
              className="bg-accent text-accent-foreground"
            >
              Nuevo
            </Badge>
          )}
          {product.isLimited && <Badge variant="destructive">Limitado</Badge>}
          {product.isBestseller && (
            <Badge
              variant="secondary"
              className="bg-yellow-100 text-yellow-800"
            >
              Bestseller
            </Badge>
          )}
          {product.originalPrice && (
            <Badge variant="secondary">-{getDiscountPercentage()}%</Badge>
          )}
        </div>

        <div className="absolute top-3 right-3 flex flex-col gap-2 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100">
          <WishlistButton
            productId={product.id}
            productSlug={product.slug}
            productName={product.name}
            productPrice={product.price}
            productImage={mainImage}
            size="sm"
          />
        </div>

        <div className="absolute bottom-3 left-3 right-3 transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100">
          <ProductQuickAdd
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              originalPrice: product.originalPrice,
              stock: productStock,
              image: mainImage,
            }}
          >
            <Button className="w-full" size="sm">
              <ShoppingBag className="h-4 w-4 mr-2" />
              Agregar al carrito
            </Button>
          </ProductQuickAdd>
        </div>

        <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
          <div>
            <div className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">
              {product.category}
            </div>
            <h3 className="text-sm sm:text-base font-medium text-foreground group-hover:text-accent transition-colors line-clamp-2">
              {product.name}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-base sm:text-lg font-bold text-foreground">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-xs sm:text-sm text-muted-foreground line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>
            <div className="hidden sm:block text-xs text-muted-foreground whitespace-nowrap">
              {product.sizes.length} tallas
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ProductSkeleton() {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="aspect-square bg-muted animate-pulse" />
        <div className="p-4 space-y-3">
          <div className="h-3 bg-muted animate-pulse rounded" />
          <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
          <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
          <div className="h-4 bg-muted animate-pulse rounded w-1/3" />
        </div>
      </CardContent>
    </Card>
  );
}

export function ProductGrid({ products, loading = false }: ProductGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
        {Array.from({ length: 12 }).map((_, index) => (
          <ProductSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
          <ShoppingBag className="h-12 w-12 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold mb-2">
          No se encontraron productos
        </h3>
        <p className="text-muted-foreground mb-6 max-w-md">
          Intenta ajustar tus filtros o buscar con términos diferentes para
          encontrar lo que buscas.
        </p>
        <Button variant="outline">Limpiar filtros</Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
