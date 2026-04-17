import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { verifyPassword, signAccessToken, issueAndStoreRefreshToken, setAuthCookies } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"
import { createHash } from "crypto"

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
})

function clientId(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? ""
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.ip ?? "unknown"
  return { ip, fingerprint: createHash("sha256").update(`${ip}|${ua}`).digest("hex") }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 400 })
  }

  const { email, password } = parsed.data
  const { ip, fingerprint } = clientId(req)
  const { allowed } = await rateLimit(`login:${email}:${ip}`)
  if (!allowed) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, passwordHash: true, emailVerifiedAt: true },
  })

  if (!user) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 })
  }

  if (!user.emailVerifiedAt) {
    return NextResponse.json({ error: "Verifica tu correo antes de iniciar sesión" }, { status: 403 })
  }

  const valid = await verifyPassword(user.passwordHash, password)
  if (!valid) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 })
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

  const [accessToken, refresh] = await Promise.all([
    signAccessToken({ sub: user.id, email: user.email, name: user.name }),
    issueAndStoreRefreshToken(user.id, fingerprint),
  ])

  await setAuthCookies(accessToken, refresh.refreshToken)

  return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } })
}
