import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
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
      },
    })

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    const reviewsStats = await prisma.review.aggregate({
      where: { productId: product.id, isApproved: true },
      _avg: { rating: true },
      _count: { id: true },
    })

    const colors = [...new Set(product.variants.filter(v => v.color).map(v => v.color!))]
    const sizes = [...new Set(product.variants.filter(v => v.size).map(v => v.size!))]
    const totalStock = product.variants.reduce(
      (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
      0
    )

    const productImages = product.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      sortOrder: img.sortOrder,
    }))

    const variantImages = product.variants.flatMap((v) =>
      v.images.map((img) => ({
        id: img.id,
        url: img.url,
        alt: img.color || v.color || null,
        sortOrder: img.sortOrder,
      }))
    )

    const allImages = productImages.length > 0 ? productImages : variantImages

    return NextResponse.json({
      id: product.id,
      sku: product.sku,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: Number(product.price),
      currency: product.currency,
      category: product.category,
      material: product.material,
      colors,
      sizes,
      features: product.features,
      isActive: product.isActive,
      isNew: product.isNew,
      isLimited: product.isLimited,
      isBestseller: product.isBestseller,
      rating: product.rating,
      originalPrice: product.originalPrice ? Number(product.originalPrice) : null,
      stock: totalStock,
      images: allImages,
      reviews: product.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        authorName: r.authorName,
        createdAt: r.createdAt.toISOString(),
      })),
      reviewsSummary: {
        averageRating: reviewsStats._avg.rating ?? 0,
        totalReviews: reviewsStats._count.id,
      },
    })
  } catch (error) {
    console.error("Error fetching product:", error)
    return NextResponse.json({ error: "Error fetching product" }, { status: 500 })
  }
}