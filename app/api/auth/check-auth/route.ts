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

    let payload: { sub: string; email: string; name: string } | null = null
    let needsTokenRefresh = false

    if (accessToken) {
      try {
        const result = await jwtVerify(accessToken, getSecret())
        payload = result.payload as { sub: string; email: string; name: string }
      } catch {
        needsTokenRefresh = true
      }
    } else {
      needsTokenRefresh = true
    }

    if (!payload && refreshToken) {
      const record = await findValidRefreshToken(refreshToken)
      if (record) {
        const user = await prisma.user.findUnique({
          where: { id: record.userId },
          select: { id: true, email: true, name: true },
        })
        if (user) {
          payload = { sub: user.id, email: user.email, name: user.name }
          needsTokenRefresh = true
        }
      }
    }

    if (!payload) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true },
    })

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    const response = NextResponse.json({ authenticated: true, user })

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
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 500 })
  }
}
