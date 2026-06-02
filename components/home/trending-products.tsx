import Link from "next/link";
import Image from "next/image";
import { memo } from "react";
import { TrendingUp, ArrowRight, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getSupabaseImageUrl } from "@/lib/image-utils";
import { getMainImageUrl } from "@/lib/utils/image";

type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number | null;
  category: string | null;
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

const TrendingCardImage = memo(function TrendingCardImage({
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

const TrendingProductCard = memo(function TrendingProductCard({
  product,
  rank,
}: {
  product: Product;
  rank: number;
}) {
  const mainImage = getSupabaseImageUrl(
    getMainImageUrl(product.images) || product.image || "",
  );

  return (
    <Link
      href={`/products/${product.slug || product.id}`}
      className="group block relative overflow-hidden rounded-lg bg-card border border-border/50 hover:border-accent/50 transition-all duration-300 hover-lift"
    >
      <div className="absolute top-4 left-4 z-10">
        <div className="flex items-center gap-1.5 bg-accent text-accent-foreground px-3 py-1.5 rounded-full text-sm font-bold">
          <Flame className="h-4 w-4" />#{rank}
        </div>
      </div>

      {product.isBestseller && (
        <div className="absolute top-4 right-4 z-10">
          <Badge variant="secondary" className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            Bestseller
          </Badge>
        </div>
      )}

      <div className="relative aspect-square overflow-hidden bg-muted">
        <TrendingCardImage
          src={mainImage}
          alt={product.name}
          productName={product.name}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      <div className="p-5 space-y-2">
        <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
          {product.category}
        </div>
        <h3 className="text-lg font-bold text-foreground group-hover:text-accent transition-colors leading-tight line-clamp-2">
          {product.name}
        </h3>
        <div className="flex items-center justify-between pt-1">
          <span className="text-xl font-bold text-foreground">
            {formatPrice(product.price)}
          </span>
          <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    </Link>
  );
});

export const TrendingProductCardMemo = TrendingProductCard;

export function TrendingProductsSection({ products }: { products: Product[] }) {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex items-center gap-2 bg-accent text-accent-foreground px-4 py-2 rounded-full">
              <Flame className="h-5 w-5" />
              <span className="text-sm font-bold uppercase tracking-wide">
                En tendencia
              </span>
            </div>
          </div>

          <h2 className="text-5xl lg:text-7xl font-bold tracking-tight leading-none mb-6">
            Lo que está
            <br />
            <span className="font-serif italic text-accent">
              arrasando
            </span>{" "}
            ahora
          </h2>

          <p className="text-xl text-muted-foreground leading-relaxed max-w-2xl">
            Las gorras más populares del momento. Descubre los estilos que están
            conquistando las calles y únete a la tendencia.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {products.map((product, index) => (
            <TrendingProductCard
              key={product.id}
              product={product}
              rank={index + 1}
            />
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8 border-t border-border">
          <div>
            <p className="text-sm text-muted-foreground mb-1">
              Actualizado cada hora
            </p>
            <p className="text-lg font-medium">
              Basado en productos más vendidos
            </p>
          </div>
          <Button size="lg" asChild>
            <Link href="/collections">
              Ver todos los productos en tendencia
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
