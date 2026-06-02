import Link from "next/link";
import Image from "next/image";
import { memo } from "react";
import { Heart, ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProductQuickAdd } from "@/components/product/product-quick-add";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { getSupabaseImageUrl } from "@/lib/image-utils";
import { getMainImageUrl } from "@/lib/utils/image";

type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number | null;
  category: string | null;
  colors: string[];
  sizes: string[];
  isNew: boolean;
  isLimited: boolean;
  isBestseller: boolean;
  stock: number;
  image: string | null;
  images: { id: string; url: string; alt: string | null; sortOrder: number }[];
};

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(price);
};

const getDiscountPercentage = (original: number, current: number) => {
  if (!original || original <= current) return 0;
  return Math.round(((original - current) / original) * 100);
};

const ProductCardImage = memo(function ProductCardImage({
  src,
  alt,
  productName,
}: {
  src: string;
  alt: string;
  productName: string;
}) {
  if (!src) {
    return (
      <div className="w-full h-full bg-muted flex items-center justify-center">
        <span className="text-muted-foreground text-sm">Sin imagen</span>
      </div>
    );
  }

  return (
    <Image
      src={getSupabaseImageUrl(src)}
      alt={alt || productName}
      fill
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      quality={85}
      className="object-cover transition-transform duration-500 group-hover:scale-105"
      loading="lazy"
    />
  );
});

const ProductCardBase = memo(function ProductCardBase({
  product,
  showQuickAdd = false,
}: {
  product: Product;
  showQuickAdd?: boolean;
}) {
  const mainImage = getSupabaseImageUrl(
    getMainImageUrl(product.images) || product.image || "",
  );
  const discount = getDiscountPercentage(
    product.originalPrice || 0,
    product.price,
  );

  return (
    <Card className="group overflow-hidden border-border/50 hover:border-accent/50 transition-all duration-300 hover-lift relative">
      <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
        <WishlistButton
          productId={product.id}
          productSlug={product.slug}
          productName={product.name}
          productPrice={product.price}
          productImage={mainImage}
          size="sm"
        />
      </div>

      {showQuickAdd && (
        <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
          <ProductQuickAdd
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              originalPrice: product.originalPrice,
              stock: product.stock ?? 0,
              image: mainImage,
            }}
          >
            <Button className="w-full" size="sm">
              <ShoppingBag className="h-4 w-4 mr-2" />
              Agregar al carrito
            </Button>
          </ProductQuickAdd>
        </div>
      )}

      <CardContent className="p-0">
        <Link
          href={`/products/${product.slug || product.id}`}
          className="block"
        >
          <div className="relative aspect-square overflow-hidden">
            <ProductCardImage
              src={mainImage}
              alt={product.name}
              productName={product.name}
            />

            <div className="absolute top-3 left-3 flex flex-col gap-2">
              {product.isNew && (
                <Badge
                  variant="default"
                  className="bg-accent text-accent-foreground"
                >
                  Nuevo
                </Badge>
              )}
              {product.isLimited && (
                <Badge variant="destructive">Limitado</Badge>
              )}
              {discount > 0 && <Badge variant="secondary">-{discount}%</Badge>}
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide">
                {product.category}
              </div>
              <h3 className="font-medium text-foreground group-hover:text-accent transition-colors line-clamp-2">
                {product.name}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-foreground">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice &&
                product.originalPrice > product.price && (
                  <span className="text-sm text-muted-foreground line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
            </div>
          </div>
        </Link>
      </CardContent>
    </Card>
  );
});

export const ProductCard = memo(ProductCardBase);

export function FeaturedProductsSection({ products }: { products: Product[] }) {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <Badge variant="outline" className="w-fit mx-auto">
            Productos destacados
          </Badge>
          <h2 className="text-4xl lg:text-5xl font-bold tracking-tight">
            Lo mas{" "}
            <span className="font-serif italic text-accent">exclusivo</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Descubre nuestra selección curada de gorras premium que están
            marcando tendencia
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} showQuickAdd />
          ))}
        </div>

        <div className="text-center">
          <Button variant="outline" size="lg" asChild>
            <Link href="/collections">
              Ver toda la colección
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
