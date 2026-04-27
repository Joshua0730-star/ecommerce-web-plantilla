import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const [categories, products] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        select: { category: true },
        distinct: ["category"],
        orderBy: { category: "asc" },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { colors: true, sizes: true, category: true, isNew: true, isBestseller: true, isLimited: true },
      }),
    ])

    const validCategories = categories.filter((c) => c.category !== null).map((c) => c.category as string)

    const colorCount: Record<string, number> = {}
    const sizeCount: Record<string, number> = {}
    const categoryCount: Record<string, number> = {}

    for (const product of products) {
      if (product.category) {
        categoryCount[product.category] = (categoryCount[product.category] || 0) + 1
      }

      for (const color of product.colors) {
        colorCount[color] = (colorCount[color] || 0) + 1
      }

      for (const size of product.sizes) {
        sizeCount[size] = (sizeCount[size] || 0) + 1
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
        label: size,
        count,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))

    const categoryOptions = validCategories.map((cat) => ({
      id: cat.toLowerCase().replace(/\s+/g, "-"),
      label: cat,
      count: categoryCount[cat] || 0,
    }))

    const collectionOptions = [
      { id: "isNew", label: "Nuevo", count: products.filter((p) => p.isNew).length },
      { id: "isBestseller", label: "Bestseller", count: products.filter((p) => p.isBestseller).length },
      { id: "isLimited", label: "Edición Limitada", count: products.filter((p) => p.isLimited).length },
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
        totalProducts: products.length,
      },
    })
  } catch (error) {
    console.error("Error fetching filters:", error)
    return NextResponse.json({ error: "Error fetching filters" }, { status: 500 })
  }
}