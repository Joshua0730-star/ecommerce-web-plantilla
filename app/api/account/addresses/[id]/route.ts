import { NextResponse, type NextRequest } from "next/server"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UpdateAddressSchema } from "@/lib/validation/schemas"
import { log } from "@/lib/logger"

export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const parsed = UpdateAddressSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", issues: parsed.error.flatten() },
      { status: 400 }
    )
  }

  try {
    const existing = await prisma.address.findFirst({ where: { id, userId: user.id } })
    if (!existing) return NextResponse.json({ error: "No encontrada" }, { status: 404 })

    const address = await prisma.address.update({
      where: { id },
      data: parsed.data,
    })
    return NextResponse.json({ address })
  } catch (err) {
    log.error("Failed to update address", { error: (err as Error).message, userId: user.id, id })
    return NextResponse.json({ error: "Error al actualizar" }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  try {
    const existing = await prisma.address.findFirst({ where: { id, userId: user.id } })
    if (!existing) return NextResponse.json({ error: "No encontrada" }, { status: 404 })

    // Verifica que la dirección no esté usada en pedidos antes de borrar
    const usedInOrders = await prisma.order.count({
      where: {
        OR: [{ shippingAddressId: id }, { billingAddressId: id }],
      },
    })
    if (usedInOrders > 0) {
      // Soft-detach: simplemente desvincula del usuario
      await prisma.address.update({
        where: { id },
        data: { userId: null },
      })
      return NextResponse.json({ ok: true, detached: true })
    }

    await prisma.address.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    log.error("Failed to delete address", { error: (err as Error).message, userId: user.id, id })
    return NextResponse.json({ error: "Error al eliminar" }, { status: 500 })
  }
}
