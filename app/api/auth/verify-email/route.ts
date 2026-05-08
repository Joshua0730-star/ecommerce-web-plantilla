import { NextResponse, type NextRequest } from "next/server"
import { ipAddress } from "@vercel/functions";
import { z } from "zod"
import { createHash } from "crypto"
import { prisma } from "@/lib/prisma"
import { signAccessToken, issueAndStoreRefreshToken, setAuthCookies } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"

const schema = z.object({
  email: z.string().trim().email().toLowerCase(),
  code: z.string().trim().length(6),
})

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 })
  }

  const { email, code } = parsed.data
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ipAddress(req) ?? "unknown"
  const { allowed } = await rateLimit(`verify:${email}:${ip}`)
  if (!allowed) {
    return NextResponse.json({ error: "Demasiados intentos" }, { status: 429 })
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, emailVerifiedAt: true },
  })
  if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
  if (user.emailVerifiedAt) return NextResponse.json({ message: "Correo ya verificado" }, { status: 200 })

  const codeHash = createHash("sha256").update(code).digest("hex")
  const record = await prisma.verificationCode.findFirst({
    where: {
      userId: user.id,
      purpose: "REGISTER_EMAIL",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  })

  if (!record || record.codeHash !== codeHash) {
    return NextResponse.json({ error: "Código inválido o expirado" }, { status: 400 })
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date() },
    }),
    prisma.verificationCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    }),
    prisma.verificationCode.deleteMany({
      where: {
        userId: user.id,
        purpose: "REGISTER_EMAIL",
        consumedAt: null,
        id: { not: record.id },
      },
    }),
  ])

  const [accessToken, refresh] = await Promise.all([
    signAccessToken({ sub: user.id, email: user.email, name: user.name }),
    issueAndStoreRefreshToken(user.id),
  ])

  const response = NextResponse.json({ message: "Correo verificado", user: { email: user.email, name: user.name } })
  
  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 120 * 60,
  }
  
  response.cookies.set("access_token", accessToken, cookieOpts)
  response.cookies.set("refresh_token", refresh.refreshToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60,
  })

  return response
}
