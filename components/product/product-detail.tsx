"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ProductQuickAdd } from "@/components/product/product-quick-add";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { formatPriceCOP } from "@/lib/utils/price";
import { getSupabaseImageUrl } from "@/lib/image-utils";
import { getMainImageUrl } from "@/lib/utils/image";
import { getColorHex } from "@/lib/product-colors";
import {
  ShoppingBag,
  Heart,
  Star,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
} from "lucide-react";

interface ColorOption {
  id: string;
  name: string;
  value: string;
  available: boolean;
  images: { id: string; url: string }[];
}

interface SizeOption {
  id: string;
  name: string;
  available: boolean;
}

interface VariantStock {
  color: string;
  size: string;
  stock: number;
  images: { id: string; url: string }[];
}

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
  user: { name: string | null } | null;
}

interface ProductData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  sku: string;
  price: number;
  originalPrice: number | null;
  isNew: boolean;
  isLimited: boolean;
  isBestseller: boolean;
  rating: number;
  features: string[];
  images: { id: string; url: string; alt: string | null }[];
  reviews: Review[];
  formattedColors: ColorOption[];
  formattedSizes: SizeOption[];
  variantsData: VariantStock[];
  defaultColorId: string | null;
  defaultSizeId: string | null;
}

interface ProductDetailProps {
  product: ProductData;
  reviewsStats: { _avg: { rating: number | null }; _count: { id: number } };
}

export function ProductDetail({ product, reviewsStats }: ProductDetailProps) {
  const [selectedColor, setSelectedColor] = useState(
    product.defaultColorId || "",
  );
  const [selectedSize, setSelectedSize] = useState(product.defaultSizeId || "");
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [autoPlayInterval, setAutoPlayInterval] =
    useState<NodeJS.Timeout | null>(null);

  const currentVariant = product.variantsData.find(
    (v) =>
      v.color.toLowerCase() === selectedColor.toLowerCase() &&
      v.size.toUpperCase() === selectedSize.toUpperCase(),
  );
  const stock = currentVariant?.stock || 0;

  const currentColorData = product.formattedColors.find(
    (c) => c.id.toLowerCase() === selectedColor.toLowerCase(),
  );

  const variantImages = currentColorData?.images || [];
  const productImages = product.images || [];
  const displayImages =
    variantImages.length > 0 ? variantImages : productImages;
  const hasVariantImages = variantImages.length > 0;

  const mainImage =
    displayImages.length > 0
      ? getSupabaseImageUrl(displayImages[currentImageIndex]?.url)
      : "/placeholder.svg";

  const hasDiscount =
    product.originalPrice && product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100,
      )
    : 0;

  const hasColors = product.formattedColors.length > 0;
  const hasSizes = product.formattedSizes.length > 0;

  useEffect(() => {
    if (currentImageIndex >= displayImages.length) {
      setCurrentImageIndex(0);
    }
  }, [displayImages.length]);

  useEffect(() => {
    if (hasVariantImages && displayImages.length > 1) {
      if (autoPlayInterval) clearInterval(autoPlayInterval);
      const interval = setInterval(() => {
        setCurrentImageIndex((prev) => (prev + 1) % displayImages.length);
      }, 8000);
      setAutoPlayInterval(interval);
    }
    return () => {
      if (autoPlayInterval) clearInterval(autoPlayInterval);
    };
  }, [hasVariantImages, displayImages.length, selectedColor]);

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % displayImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex(
      (prev) => (prev - 1 + displayImages.length) % displayImages.length,
    );
  };

  const handleColorChange = (colorId: string) => {
    setSelectedColor(colorId);
    setCurrentImageIndex(0);
    if (autoPlayInterval) clearInterval(autoPlayInterval);
  };

  return (
    <>
      <div className="space-y-4">
        <div className="relative aspect-square overflow-hidden rounded-lg bg-muted group">
          {mainImage ? (
            <Image
              src={mainImage}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-muted-foreground">Sin imagen</span>
            </div>
          )}

          {displayImages.length > 1 && (
            <>
              <button
                onClick={prevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-white/80 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={nextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-white/80 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="absolute top-4 left-4 flex flex-col gap-2">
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

          {displayImages.length > 1 && (
            <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentImageIndex + 1} / {displayImages.length}
            </div>
          )}
        </div>

        {displayImages.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {displayImages.map((image, idx) => (
              <div
                key={image.id}
                onClick={() => setCurrentImageIndex(idx)}
                className="relative aspect-square overflow-hidden rounded-lg bg-muted border-2 border-transparent hover:border-accent transition-colors cursor-pointer"
              >
                <Image
                  src={getSupabaseImageUrl(image.url)}
                  alt={`${product.name} - ${idx + 1}`}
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
            {product.category || "ShopyJay"}
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            {product.name}
          </h1>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-1">
              {(() => {
                const displayRating =
                  product.rating > 0
                    ? product.rating
                    : reviewsStats._avg.rating || 0;
                return Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < Math.round(displayRating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted"
                    }`}
                  />
                ));
              })()}
              <span className="text-sm text-muted-foreground ml-2">
                ({reviewsStats._count.id} reseñas)
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline gap-4">
            <span className="text-4xl font-bold">
              {formatPriceCOP(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xl text-muted-foreground line-through">
                {formatPriceCOP(product.originalPrice)}
              </span>
            )}
          </div>
          {product.originalPrice && product.originalPrice > product.price && (
            <p className="text-sm text-green-600 font-medium">
              Ahorras {formatPriceCOP(product.originalPrice - product.price)}
            </p>
          )}
        </div>

        <Separator />

        {product.description && (
          <div>
            <h3 className="font-semibold mb-2">Descripción</h3>
            <p className="text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          </div>
        )}

        {product.features && product.features.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Características</h3>
            <ul className="space-y-2">
              {product.features.map((feature, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 text-muted-foreground"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasColors && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                Color:{" "}
                <span className="font-normal text-muted-foreground">
                  {product.formattedColors.find(
                    (c) => c.id.toLowerCase() === selectedColor.toLowerCase(),
                  )?.name || "Selecciona un color"}
                </span>
              </h3>
              {hasVariantImages && (
                <span className="text-xs text-muted-foreground">
                  Imágenes de esta variante
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              {product.formattedColors.map((color) => (
                <button
                  key={color.id}
                  disabled={!color.available}
                  onClick={() => color.available && handleColorChange(color.id)}
                  className={`relative w-12 h-12 rounded-full border-2 transition-all ${
                    selectedColor.toLowerCase() === color.id.toLowerCase()
                      ? "border-accent scale-110"
                      : "border-border hover:border-accent/50"
                  } ${!color.available ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                  style={{ backgroundColor: getColorHex(color.id) }}
                  title={color.name}
                >
                  {selectedColor.toLowerCase() === color.id.toLowerCase() && (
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
            {product.formattedColors.some((c) => !c.available) && (
              <p className="text-xs text-muted-foreground">
                Los colores tachados no están disponibles
              </p>
            )}
          </div>
        )}

        {hasSizes && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                Talla:{" "}
                <span className="font-normal text-muted-foreground">
                  {product.formattedSizes.find(
                    (s) => s.id.toUpperCase() === selectedSize.toUpperCase(),
                  )?.name || "Selecciona una talla"}
                </span>
              </h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {product.formattedSizes.map((size) => {
                const isSelected =
                  selectedSize.toUpperCase() === size.id.toUpperCase();
                return (
                  <div key={size.id} className="relative">
                    <button
                      disabled={!size.available}
                      onClick={() => size.available && setSelectedSize(size.id)}
                      className={`w-full flex items-center justify-center h-12 border-2 rounded-lg transition-all text-sm font-medium ${
                        isSelected
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border hover:border-accent/50"
                      } ${!size.available ? "opacity-50 cursor-not-allowed bg-muted" : ""}`}
                    >
                      {size.name}
                    </button>
                    {!size.available && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-8 h-0.5 bg-muted-foreground rotate-45" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {product.formattedSizes.some((s) => !s.available) && (
              <p className="text-xs text-muted-foreground">
                Las tallas tachadas no están disponibles
              </p>
            )}
          </div>
        )}

        <Separator />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span
              className={`text-sm font-medium ${stock > 0 ? "text-green-600" : "text-red-600"}`}
            >
              {stock > 0 ? `${stock} disponibles` : "Agotado"}
            </span>
            <span className="text-sm text-muted-foreground">
              SKU: {product.sku}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Cantidad
          </span>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-border rounded-lg overflow-hidden bg-background">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || stock === 0}
                className="h-10 w-10 rounded-none"
                aria-label="Disminuir cantidad"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span
                className="w-12 text-center text-base font-semibold tabular-nums"
                aria-live="polite"
              >
                {quantity}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                disabled={quantity >= stock || stock === 0}
                className="h-10 w-10 rounded-none"
                aria-label="Aumentar cantidad"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {stock > 0 && quantity >= stock && (
              <span className="text-xs text-muted-foreground">
                Máximo disponible
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <ProductQuickAdd
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              originalPrice: product.originalPrice || undefined,
              stock,
              image: mainImage,
              colors: product.formattedColors,
              sizes: product.formattedSizes,
            }}
            initialColor={selectedColor}
            initialSize={selectedSize}
            initialQuantity={quantity}
          >
            <Button size="lg" className="flex-1" disabled={stock === 0}>
              <ShoppingBag className="h-5 w-5 mr-2" />
              {stock > 0 ? "Agregar al carrito" : "Agotado"}
            </Button>
          </ProductQuickAdd>

          <WishlistButton
            productId={product.id}
            productSlug={product.slug}
            productName={product.name}
            productPrice={product.price}
            productImage={getMainImageUrl(product.images)}
            className="flex-1"
            size="lg"
          />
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

      {/* Sticky CTA mobile-only: visible al hacer scroll en la ficha */}
      <div className="md:hidden fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-muted-foreground line-clamp-1">
              {product.name}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold">
                {formatPriceCOP(product.price)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatPriceCOP(product.originalPrice ?? 0)}
                </span>
              )}
            </div>
          </div>
          <ProductQuickAdd
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              originalPrice: product.originalPrice || undefined,
              stock,
              image: mainImage,
              colors: product.formattedColors,
              sizes: product.formattedSizes,
            }}
            initialColor={selectedColor}
            initialSize={selectedSize}
            initialQuantity={quantity}
          >
            <Button size="lg" className="px-5" disabled={stock === 0}>
              <ShoppingBag className="h-5 w-5 mr-1.5" />
              {stock > 0 ? "Agregar" : "Agotado"}
            </Button>
          </ProductQuickAdd>
        </div>
      </div>
    </>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
