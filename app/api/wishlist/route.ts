import { NextRequest, NextResponse } from "next/server"
import { headers } from "next/headers"
import { prisma } from "@/lib/prisma"
import { getSessionId } from "@/lib/auth"
import { getMainImageUrl } from "@/lib/utils/image"

export async function GET() {
  try {
    const headersList = await headers()
    const sessionId = getSessionId(headersList)
    const userId = headersList.get("x-user-id") || null

    const whereClause = userId
      ? { userId }
      : sessionId
        ? { sessionId }
        : null

    if (!whereClause) {
      return NextResponse.json({ items: [] })
    }

    const wishlist = await prisma.wishlist.findMany({
      where: { ...whereClause, product: { isActive: true } },
      include: {
        product: {
          include: {
            images: {
              take: 1,
              orderBy: [{ isMain: "desc" }, { sortOrder: "asc" }],
            },
            variants: {
              where: { isActive: true },
              include: { inventory: { select: { quantity: true, reserved: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({
      items: wishlist.map((item) => {
        const totalStock = item.product.variants.reduce(
          (sum, v) => sum + (v.inventory?.quantity || 0) - (v.inventory?.reserved || 0),
          0
        )
        return {
          id: item.product.id,
          name: item.product.name,
          price: Number(item.product.price),
          image: getMainImageUrl(item.product.images) || null,
          stock: totalStock,
          addedAt: item.createdAt,
        }
      }),
    })
  } catch (error) {
    console.error("Wishlist GET error:", error)
    return NextResponse.json({ error: "Error interno" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const headersList = await headers()
    const sessionId = getSessionId(headersList)
    const userId = headersList.get("x-user-id") || null
    const { productId } = await request.json()

    if (!productId) {
      return NextResponse.json({ error: "Falta productId" }, { status: 400 })
    }

    const product = await prisma.product.findUnique({
      where: { id: productId, isActive: true },
    })

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    if (!sessionId && !userId) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const whereClause = userId
      ? { userId_productId: { userId, productId } }
      : { sessionId_productId: { sessionId: sessionId!, productId } }

    await prisma.wishlist.upsert({
      where: whereClause as any,
      create: {
        ...(sessionId ? { sessionId } : {}),
        ...(userId ? { userId } : {}),
        productId,
      },
      update: {
        createdAt: new Date(),
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Wishlist POST error:", error)
    return NextResponse.json({ error: "Error interno" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const headersList = await headers()
    const sessionId = getSessionId(headersList)
    const userId = headersList.get("x-user-id") || null
    const { productId } = await request.json()

    if (!productId) {
      return NextResponse.json({ error: "Falta productId" }, { status: 400 })
    }

    if (!sessionId && !userId) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const whereClause = userId
      ? { userId, productId }
      : { sessionId, productId }

    await prisma.wishlist.deleteMany({
      where: whereClause as any,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Wishlist DELETE error:", error)
    return NextResponse.json({ error: "Error interno" }, { status: 500 })
  }
}