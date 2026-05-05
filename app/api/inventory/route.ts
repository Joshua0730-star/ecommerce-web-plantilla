import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAuth } from "@/lib/auth"
import { log, instrument } from "@/lib/logger"

const INVENTORY_CACHE_TTL = 60

export async function GET(request: Request) {
  const inst = instrument("api.getInventory")
  try {
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get("productId")
    const variantId = searchParams.get("variantId")
    const lowStock = searchParams.get("lowStock") === "true"

    const where: any = {}

    if (productId) {
      const variants = await prisma.productVariant.findMany({
        where: { productId },
        include: { inventory: true },
      })
      const variantIds = variants.map((v) => v.id)
      where.variantId = { in: variantIds }
    }

    if (variantId) {
      where.variantId = variantId
    }

    if (lowStock) {
      where.quantity = { lte: 5 }
    }

    const inventory = await prisma.inventory.findMany({
      where,
      include: {
        variant: {
          include: {
            product: { select: { id: true, name: true, slug: true } },
          },
        },
      },
      orderBy: { quantity: "asc" },
      take: 50,
    })

    return NextResponse.json({
      inventory: inventory.map((inv) => ({
        id: inv.id,
        variantId: inv.variantId,
        variant: inv.variant,
        quantity: inv.quantity,
        reserved: inv.reserved,
        available: inv.quantity - inv.reserved,
        location: inv.location,
      })),
    })
  } catch (error) {
    log.error("Failed to get inventory", { error: (error as Error).message })
    return inst.error(error as Error)
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth()
  if (auth instanceof NextResponse) return auth
  if (auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const inst = instrument("api.updateInventory")
  try {
    const body = await request.json()
    const { variantId, quantity, location, action } = body

    if (!variantId) {
      return NextResponse.json({ error: "variantId is required" }, { status: 400 })
    }

    const current = await prisma.inventory.findUnique({
      where: { variantId },
    })

    if (!current) {
      return NextResponse.json({ error: "Inventory not found" }, { status: 404 })
    }

    let newQuantity = quantity

    if (action === "add") {
      newQuantity = current.quantity + (quantity || 0)
    } else if (action === "subtract") {
      newQuantity = Math.max(0, current.quantity - (quantity || 0))
    }

    const updated = await prisma.inventory.update({
      where: { variantId },
      data: {
        quantity: newQuantity,
        location: location || current.location,
      },
    })

    log.info("Inventory updated", {
      variantId,
      newQuantity,
      action,
      updatedBy: auth.id,
    })

    return NextResponse.json({
      inventory: {
        quantity: updated.quantity,
        reserved: updated.reserved,
        available: updated.quantity - updated.reserved,
        location: updated.location,
      },
    })
  } catch (error) {
    log.error("Failed to update inventory", { error: (error as Error).message })
    return inst.error(error as Error)
  }
}