import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const [categories, variants] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        select: { category: true },
        distinct: ["category"],
        orderBy: { category: "asc" },
      }),
      prisma.productVariant.findMany({
        where: { product: { isActive: true }, isActive: true },
        select: { color: true, size: true },
      }),
    ])

    const validCategories = categories.filter((c) => c.category !== null).map((c) => c.category as string)
    
    const categoryCount: Record<string, number> = {}
    for (const cat of validCategories) {
      categoryCount[cat] = (categoryCount[cat] || 0) + 1
    }

    const colorCount: Record<string, number> = {}
    const sizeCount: Record<string, number> = {}

    for (const variant of variants) {
      if (variant.color) {
        colorCount[variant.color] = (colorCount[variant.color] || 0) + 1
      }
      if (variant.size) {
        sizeCount[variant.size] = (sizeCount[variant.size] || 0) + 1
      }
    }

    const colorOptions = Object.entries(colorCount)
      .map(([color, count]) => ({
        id: color.toLowerCase(),
        label: color,
        count,
      }))
      .sort((a, b) => b.count - a.count)

    const sizeOptions = Object.entries(sizeCount)
      .map(([size, count]) => ({
        id: size.toLowerCase(),
        label: size.toUpperCase(),
        count,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))

    const categoryOptions = validCategories.map((cat) => ({
      id: cat.toLowerCase().replace(/\s+/g, "-"),
      label: cat,
      count: categoryCount[cat] || 0,
    }))

    const productsCount = await prisma.product.count({ where: { isActive: true } })
    const collectionOptions = [
      { id: "isNew", label: "Nuevo", count: await prisma.product.count({ where: { isActive: true, isNew: true } }) },
      { id: "isBestseller", label: "Bestseller", count: await prisma.product.count({ where: { isActive: true, isBestseller: true } }) },
      { id: "isLimited", label: "Edición Limitada", count: await prisma.product.count({ where: { isActive: true, isLimited: true } }) },
    ].filter((o) => o.count > 0)

    return NextResponse.json({
      filters: {
        category: { title: "Categoría", options: categoryOptions },
        collection: { title: "Colección", options: collectionOptions },
        color: { title: "Color", options: colorOptions },
        size: { title: "Talla", options: sizeOptions },
      },
      metadata: {
        minPrice: 20000,
        maxPrice: 200000,
        totalProducts: productsCount,
      },
    })
  } catch (error) {
    console.error("Error fetching filters:", error)
    return NextResponse.json({ error: "Error fetching filters" }, { status: 500 })
  }
}