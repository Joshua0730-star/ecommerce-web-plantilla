import { NextResponse, type NextRequest } from "next/server"
import { jwtVerify } from "jose"
import { prisma } from "@/lib/prisma"
import {
  findValidRefreshToken,
  signAccessToken,
  rotateRefreshToken,
  authCookies,
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} from "@/lib/auth"

export const dynamic = "force-dynamic"

function getSecret() {
  const secret = process.env.ACCESS_TOKEN_SECRET
  if (!secret) throw new Error("ACCESS_TOKEN_SECRET missing")
  return new TextEncoder().encode(secret)
}

function parseCookies(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {}
  for (const pair of cookieHeader.split(";")) {
    const [key, ...rest] = pair.split("=")
    if (key && rest.length > 0) {
      cookies[key.trim()] = rest.join("=").trim()
    }
  }
  return cookies
}

export async function GET(req: NextRequest) {
  try {
    const cookieHeader = req.headers.get("cookie") || ""
    const cookies = parseCookies(cookieHeader)

    const accessToken = cookies[authCookies.access]
    const refreshToken = cookies[authCookies.refresh]

    let userId: string | null = null
    let needsTokenRefresh = false

    if (accessToken) {
      try {
        const result = await jwtVerify(accessToken, getSecret())
        userId = result.payload.sub as string
      } catch {
        needsTokenRefresh = true
      }
    } else {
      needsTokenRefresh = true
    }

    if (!userId && refreshToken) {
      const record = await findValidRefreshToken(refreshToken)
      if (record) {
        userId = record.userId
        needsTokenRefresh = true
      }
    }

    if (!userId) {
      return NextResponse.json({ user: null }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, lastLoginAt: true },
    })

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 })
    }

    const response = NextResponse.json({ user })

    if (needsTokenRefresh && refreshToken) {
      const [newAccessToken, rotated] = await Promise.all([
        signAccessToken({ sub: user.id, email: user.email, name: user.name }),
        rotateRefreshToken(refreshToken, user.id),
      ])

      response.cookies.set(authCookies.access, newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: ACCESS_TOKEN_TTL,
      })
      response.cookies.set(authCookies.refresh, rotated.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: REFRESH_TOKEN_TTL,
      })
    }

    return response
  } catch (error: any) {
    return NextResponse.json(
      { user: null, debug: { error: error.message } },
      { status: 500 }
    )
  }
}
