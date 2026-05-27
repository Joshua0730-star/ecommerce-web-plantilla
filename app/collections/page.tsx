import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CollectionsClient } from "@/components/catalog/collections-client";
import { Skeleton } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";
export const revalidate = 60;

async function getInitialProducts() {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      take: 20,
      orderBy: { createdAt: "desc" },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          where: { isActive: true },
          include: {
            inventory: true,
            images: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });

    return products.map((product) => {
      const allColors = product.variants
        .flatMap((v) => (v.color ? [v.color] : []))
        .filter(Boolean);
      const allSizes = product.variants
        .flatMap((v) => (v.size ? [v.size] : []))
        .filter(Boolean);
      const totalStock = product.variants.reduce(
        (sum, v) =>
          sum + (v.inventory?.quantity ?? 0) - (v.inventory?.reserved ?? 0),
        0,
      );

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: Number(product.price),
        originalPrice: product.originalPrice
          ? Number(product.originalPrice)
          : null,
        currency: product.currency || "COP",
        category: product.category,
        material: product.material,
        colors: [...new Set(allColors)] as string[],
        sizes: [...new Set(allSizes)] as string[],
        isNew: product.isNew,
        isLimited: product.isLimited,
        isBestseller: product.isBestseller,
        stock: totalStock,
        image:
          product.images[0]?.url || product.variants[0]?.images[0]?.url || "",
        images: product.images.map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt,
          sortOrder: img.sortOrder,
        })),
      };
    });
  } catch (error) {
    console.error("Error fetching initial products:", error);
    return [];
  }
}

async function getFilters() {
  try {
    const [products, variants, newCount, bestsellerCount, limitedCount] =
      await Promise.all([
        prisma.product.findMany({
          where: { isActive: true },
          select: { category: true, price: true },
        }),
        prisma.productVariant.findMany({
          where: { isActive: true, product: { isActive: true } },
          select: { color: true, size: true },
        }),
        prisma.product.count({ where: { isActive: true, isNew: true } }),
        prisma.product.count({ where: { isActive: true, isBestseller: true } }),
        prisma.product.count({ where: { isActive: true, isLimited: true } }),
      ]);

    const categoryMap = new Map<string, number>();
    let minPrice = Infinity;
    let maxPrice = 0;

    for (const item of products) {
      if (item.category) {
        categoryMap.set(
          item.category,
          (categoryMap.get(item.category) || 0) + 1,
        );
      }
      const price = Number(item.price);
      if (price < minPrice) minPrice = price;
      if (price > maxPrice) maxPrice = price;
    }

    const colorMap = new Map<string, number>();
    const sizeMap = new Map<string, number>();
    for (const v of variants) {
      if (v.color) colorMap.set(v.color, (colorMap.get(v.color) || 0) + 1);
      if (v.size) sizeMap.set(v.size, (sizeMap.get(v.size) || 0) + 1);
    }

    const collectionOptions = [
      { id: "isNew", label: "Nuevo", count: newCount },
      { id: "isBestseller", label: "Bestseller", count: bestsellerCount },
      { id: "isLimited", label: "Edición Limitada", count: limitedCount },
    ].filter((o) => o.count > 0);

    return {
      filters: {
        category: {
          title: "Categoría",
          options: Array.from(categoryMap.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([name, count]) => ({
              id: name.toLowerCase().replace(/\s+/g, "-"),
              label: name,
              count,
            })),
        },
        collection: {
          title: "Colección",
          options: collectionOptions,
        },
        color: {
          title: "Color",
          options: Array.from(colorMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([name, count]) => ({
              id: name.toLowerCase().replace(/\s+/g, "-"),
              label: name,
              count,
            })),
        },
        size: {
          title: "Talla",
          options: Array.from(sizeMap.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([name, count]) => ({
              id: name.toLowerCase().replace(/\s+/g, "-"),
              label: name.toUpperCase(),
              count,
            })),
        },
      },
      metadata: {
        minPrice: minPrice === Infinity ? 0 : minPrice,
        maxPrice: maxPrice || 200000,
        totalProducts: products.length,
      },
    };
  } catch (error) {
    console.error("Error fetching filters:", error);
    return {
      filters: {},
      metadata: { minPrice: 0, maxPrice: 200000, totalProducts: 0 },
    };
  }
}

function CollectionsSkeleton() {
  return (
    <div className="flex gap-8">
      <div className="hidden lg:block w-64 space-y-6">
        <Skeleton className="h-8 w-40" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[4/5] rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function CollectionsPage() {
  const [products, filters] = await Promise.all([
    getInitialProducts(),
    getFilters(),
  ]);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <nav className="flex items-center space-x-2 text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-8">
          <Link href="/" className="hover:text-foreground">
            Inicio
          </Link>
          <span>/</span>
          <span className="text-foreground">Colecciones</span>
        </nav>

        <div className="mb-4 sm:mb-8">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2 sm:mb-4">
            Todas las{" "}
            <span className="font-serif italic text-accent">Colecciones</span>
          </h1>
          <p className="text-sm sm:text-xl text-muted-foreground">
            Descubre nuestra colección completa diseñada para cada estilo.
          </p>
        </div>

        <Suspense fallback={<CollectionsSkeleton />}>
          <CollectionsClient
            initialProducts={products}
            initialFilters={filters}
          />
        </Suspense>
      </div>
    </div>
  );
}
