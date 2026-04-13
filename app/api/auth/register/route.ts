import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { hashPassword, signAccessToken, issueAndStoreRefreshToken, setAuthCookies } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"
import { createHash } from "crypto"

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(72),
})

function clientId(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? ""
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.ip ?? "unknown"
  return { ip, fingerprint: createHash("sha256").update(`${ip}|${ua}`).digest("hex") }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", issues: parsed.error.flatten() }, { status: 400 })
  }

  const { email, name, password } = parsed.data

  const { ip, fingerprint } = clientId(req)
  const { allowed } = await rateLimit(`register:${email}:${ip}`)
  if (!allowed) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return NextResponse.json({ error: "El correo ya está registrado" }, { status: 409 })
  }

  const passwordHash = await hashPassword(password)

  const user = await prisma.user.create({
    data: { email, name, passwordHash },
    select: { id: true, email: true, name: true },
  })

  const [accessToken, refresh] = await Promise.all([
    signAccessToken({ sub: user.id, email: user.email, name: user.name }),
    issueAndStoreRefreshToken(user.id, fingerprint),
  ])

  await setAuthCookies(accessToken, refresh.refreshToken)

  return NextResponse.json({ user }, { status: 201 })
}
