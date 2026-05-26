import { NextResponse, type NextRequest } from "next/server"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UpdateProfileSchema } from "@/lib/validation/schemas"
import { publishUserEvent } from "@/lib/events/bus"
import { log } from "@/lib/logger"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const data = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, name: true, image: true, lastLoginAt: true, role: true },
  })
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ user: data })
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const parsed = UpdateProfileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", issues: parsed.error.flatten() },
      { status: 400 }
    )
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: parsed.data.name },
      select: { id: true, name: true, email: true, lastLoginAt: true },
    })
    publishUserEvent(user.id, { type: "profile.updated", name: updated.name ?? undefined }).catch(() => { })
    return NextResponse.json({ user: updated })
  } catch (err) {
    log.error("Failed to update profile", { error: (err as Error).message, userId: user.id })
    return NextResponse.json({ error: "Error al actualizar el perfil" }, { status: 500 })
  }
}
