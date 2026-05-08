import { NextResponse, type NextRequest } from "next/server"
import { jwtVerify } from "jose"
import { prisma } from "@/lib/prisma"
import {
  findValidRefreshToken,
  authCookies,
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

    if (accessToken) {
      try {
        const result = await jwtVerify(accessToken, getSecret())
        payload = result.payload as { sub: string; email: string; name: string }
      } catch {
        // Access token expired/invalid - try refresh token
      }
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
        }
      }
    }

    if (!payload) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { email: true, name: true },
    })

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    return NextResponse.json({ authenticated: true, user })
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 500 })
  }
}
