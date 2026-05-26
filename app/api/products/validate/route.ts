import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { ids } = await request.json()

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ validIds: [] })
    }

    const sanitized = ids.filter((v): v is string => typeof v === "string").slice(0, 500)

    const products = await prisma.product.findMany({
      where: { id: { in: sanitized }, isActive: true },
      select: { id: true },
    })

    return NextResponse.json({ validIds: products.map((p) => p.id) })
  } catch (error) {
    console.error("Products validate error:", error)
    return NextResponse.json({ error: "Error interno" }, { status: 500 })
  }
}
