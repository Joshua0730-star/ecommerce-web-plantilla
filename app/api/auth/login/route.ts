import { NextResponse, type NextRequest } from "next/server"
import { ipAddress } from "@vercel/functions";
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
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ipAddress(req) ?? "unknown"
  return { ip, fingerprint: createHash("sha256").update(`${ip}|${ua}`).digest("hex") }
}

async function syncWishlistToDb(userId: string, sessionId: string | null) {
  if (!sessionId) return
  const guestWishlist = await prisma.wishlist.findMany({
    where: { sessionId },
  })
  if (guestWishlist.length === 0) return
  for (const item of guestWishlist) {
    await prisma.wishlist.upsert({
      where: {
        userId_productId: { userId, productId: item.productId },
      },
      create: { userId, productId: item.productId },
      update: { createdAt: new Date() },
    })
  }
  await prisma.wishlist.deleteMany({ where: { sessionId } })
}

export async function POST(req: NextRequest) {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] [/api/auth/login] Login request received`)

  const body = await req.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 400 })
  }

  const { email, password } = parsed.data
  const {
    fingerprint
  } = clientId(req)
  const ip = ipAddress(req);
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

  console.log(`[${timestamp}] [/api/auth/login] Tokens generated`)
  console.log(`[${timestamp}] [/api/auth/login] accessToken length: ${accessToken.length}`)

  const sessionId = req.headers.get("cart_session") || null
  await syncWishlistToDb(user.id, sessionId)

  const response = NextResponse.json({ user: { email: user.email, name: user.name } })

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

  console.log(`[${timestamp}] [/api/auth/login] Cookies set directly on response`)
  console.log(`[${timestamp}] [/api/auth/login] Set-Cookie headers:`, response.headers.getSetCookie?.().length || "N/A")

  return response
}
