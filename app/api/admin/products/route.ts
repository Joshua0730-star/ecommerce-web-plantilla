import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")
  const isActive = searchParams.get("isActive")
  const search = searchParams.get("search")

  const where: any = {}

  if (category) where.category = category
  if (isActive !== null) where.isActive = isActive === "true"
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
    ]
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      inventory: true,
      _count: {
        select: { orderItems: true, reviews: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ products })
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const body = await request.json()

  const product = await prisma.product.create({
    data: {
      sku: body.sku,
      name: body.name,
      slug: body.slug,
      description: body.description,
      price: body.price,
      category: body.category,
      material: body.material,
      colors: body.colors || [],
      sizes: body.sizes || [],
      features: body.features || [],
      careInstructions: body.careInstructions || [],
      isActive: body.isActive ?? true,
      isNew: body.isNew ?? false,
      isLimited: body.isLimited ?? false,
      originalPrice: body.originalPrice,
      ...(body.images?.length && {
        images: {
          create: body.images.map((url: string, index: number) => ({
            url,
            sortOrder: index,
          })),
        },
      }),
      ...(body.quantity !== undefined && {
        inventory: {
          create: {
            quantity: body.quantity,
            reserved: 0,
          },
        },
      }),
    },
    include: {
      images: true,
      inventory: true,
    },
  })

  return NextResponse.json({ product }, { status: 201 })
}