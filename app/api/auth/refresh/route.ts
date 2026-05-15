import { NextResponse, type NextRequest } from "next/server"
import { ipAddress } from "@vercel/functions";
import { prisma } from "@/lib/prisma"
import {
  authCookies,
  findValidRefreshToken,
  rotateRefreshToken,
  signAccessToken,
  clearAuthCookies,
  cleanupExpiredRefreshTokens,
} from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"

let lastCleanupTime = 0
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000 // 1 hour

export async function POST(req: NextRequest) {
  if (Date.now() - lastCleanupTime > CLEANUP_INTERVAL_MS) {
    cleanupExpiredRefreshTokens().catch(() => {})
    lastCleanupTime = Date.now()
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ipAddress(req) ?? "unknown"
  const limit = await rateLimit(`refresh:${ip}`)
  if (!limit.allowed) {
    return NextResponse.json({ error: "Demasiadas solicitudes de sesión" }, { status: 429 })
  }

  const refreshToken = req.cookies.get(authCookies.refresh)?.value
  if (!refreshToken) {
    return NextResponse.json({ error: "No hay sesión" }, { status: 401 })
  }

  const record = await findValidRefreshToken(refreshToken)
  if (!record) {
    await clearAuthCookies()
    return NextResponse.json({ error: "Refresh inválido" }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: record.userId },
    select: { id: true, email: true, name: true },
  })

  if (!user) {
    await clearAuthCookies()
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 })
  }

  const [accessToken, rotated] = await Promise.all([
    signAccessToken({ sub: user.id, email: user.email, name: user.name }),
    rotateRefreshToken(refreshToken, user.id, record.fingerprint ?? undefined),
  ])

  const response = NextResponse.json({ user: { email: user.email, name: user.name }, accessToken })
  
  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 120 * 60,
  }
  
  response.cookies.set("access_token", accessToken, cookieOpts)
  response.cookies.set("refresh_token", rotated.refreshToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60,
  })

  return response
}
