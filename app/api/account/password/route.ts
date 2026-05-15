import { NextResponse, type NextRequest } from "next/server"
import { getCurrentUserFromCookies, hashPassword, verifyPassword } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ChangePasswordSchema } from "@/lib/validation/schemas"
import { log } from "@/lib/logger"

export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const parsed = ChangePasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", issues: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { currentPassword, newPassword } = parsed.data

  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: "La nueva contraseña debe ser distinta a la actual" },
      { status: 400 }
    )
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    })
    if (!dbUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const ok = await verifyPassword(dbUser.passwordHash, currentPassword)
    if (!ok) {
      return NextResponse.json({ error: "Contraseña actual incorrecta" }, { status: 400 })
    }

    const newHash = await hashPassword(newPassword)
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } }),
      // Invalida sesiones activas para forzar reautenticación en otros dispositivos
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ])

    return NextResponse.json({ ok: true })
  } catch (err) {
    log.error("Failed to change password", { error: (err as Error).message, userId: user.id })
    return NextResponse.json({ error: "Error al cambiar la contraseña" }, { status: 500 })
  }
}
