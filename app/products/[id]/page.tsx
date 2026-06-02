import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductDetail } from "@/components/product/product-detail";

export const dynamic = "force-dynamic";
export const revalidate = 300;

interface Props {
  params: Promise<{ id: string }>;
}

type ColorOption = {
  id: string;
  name: string;
  value: string;
  available: boolean;
  images: { id: string; url: string }[];
};

type SizeOption = {
  id: string;
  name: string;
  available: boolean;
};

type VariantWithStock = {
  color: string | null;
  size: string | null;
  inventory: { quantity: number; reserved: number } | null;
};

async function getProduct(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
      isActive: true,
    },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { isActive: true },
        include: {
          inventory: true,
          images: { orderBy: { sortOrder: "asc" } },
        },
      },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { user: { select: { name: true } } },
      },
      _count: { select: { reviews: true } },
    },
  });

  if (!product) return null;

  const colorsMap = new Map<
    string,
    {
      id: string;
      name: string;
      value: string;
      available: boolean;
      images: { id: string; url: string }[];
    }
  >();
  const sizesMap = new Map<string, SizeOption>();
  const variantsData: {
    color: string;
    size: string;
    stock: number;
    images: { id: string; url: string }[];
  }[] = [];

  const activeVariants = product.variants || [];

  activeVariants.forEach((variant) => {
    const stock =
      (variant.inventory?.quantity || 0) - (variant.inventory?.reserved || 0);
    const variantImages = (variant.images || []).map((img) => ({
      id: img.id,
      url: img.url,
    }));

    if (variant.color) {
      const colorKey = variant.color.toLowerCase();
      const existing = colorsMap.get(colorKey);
      if (!existing || (stock > 0 && !colorsMap.get(colorKey)?.available)) {
        colorsMap.set(colorKey, {
          id: variant.color,
          name: variant.color,
          value: variant.color,
          available: stock > 0,
          images: variantImages.length > 0 ? variantImages : [],
        });
      } else if (variantImages.length > 0 && existing.images.length === 0) {
        existing.images = variantImages;
      }
    }

    if (variant.size) {
      const sizeKey = variant.size.toUpperCase();
      const existing = sizesMap.get(sizeKey);
      if (!existing || (stock > 0 && !sizesMap.get(sizeKey)?.available)) {
        sizesMap.set(sizeKey, {
          id: variant.size.toUpperCase(),
          name: variant.size.toUpperCase(),
          available: stock > 0,
        });
      }
    }

    if (variant.color && variant.size) {
      variantsData.push({
        color: variant.color,
        size: variant.size.toUpperCase(),
        stock,
        images: variantImages,
      });
    }
  });

  const defaultColor =
    Array.from(colorsMap.values()).find((c) => c.available) ||
    Array.from(colorsMap.values())[0];
  const defaultSize =
    Array.from(sizesMap.values()).find((s) => s.available) ||
    Array.from(sizesMap.values())[0];

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    category: product.category,
    sku: product.sku,
    price: Number(product.price),
    originalPrice: product.originalPrice ? Number(product.originalPrice) : null,
    isNew: product.isNew,
    isLimited: product.isLimited,
    isBestseller: product.isBestseller,
    rating: product.rating,
    features: product.features,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
    })),
    reviews: product.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      user: r.user,
    })),
    formattedColors: Array.from(colorsMap.values()).map((c) => ({
      id: c.id,
      name: c.name,
      value: c.value,
      available: c.available,
      images: c.images,
    })),
    formattedSizes: Array.from(sizesMap.values()),
    variantsData,
    defaultColorId: defaultColor?.id || null,
    defaultSizeId: defaultSize?.id || null,
  };
}

async function getReviewsStats(productId: string) {
  const stats = await prisma.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: { id: true },
  });
  return stats;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return { title: "Producto no encontrado - ShopyJay" };
  }

  return {
    title: `${product.name} - ShopyJay`,
    description: product.description || `Compra ${product.name} en ShopyJay`,
    openGraph: {
      title: product.name,
      description: product.description || "",
      images: product.images[0]?.url ? [product.images[0].url] : [],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  const reviewsStats = await getReviewsStats(product.id);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground transition-colors">
            Inicio
          </Link>
          <span>/</span>
          <Link
            href="/collections"
            className="hover:text-foreground transition-colors"
          >
            Colecciones
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                href={`/collections?category=${product.category.toLowerCase()}`}
                className="hover:text-foreground transition-colors"
              >
                {product.category}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-12 mb-20">
          <ProductDetail product={product} reviewsStats={reviewsStats} />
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
                        <p className="font-medium">
                          {review.user?.name || "Anónimo"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString(
                            "es-CO",
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <svg
                          key={i}
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill={i < review.rating ? "#fbbf24" : "none"}
                          stroke={
                            i < review.rating ? "#fbbf24" : "currentColor"
                          }
                          strokeWidth="2"
                          className={`h-4 w-4 ${i < review.rating ? "text-yellow-400" : "text-muted"}`}
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-muted-foreground">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
