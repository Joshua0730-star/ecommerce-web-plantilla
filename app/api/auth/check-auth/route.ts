import { NextResponse, type NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { jwtVerify } from "jose"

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
    const accessToken = cookies["access_token"]

    if (!accessToken) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    let payload: any
    try {
      const result = await jwtVerify(accessToken, getSecret())
      payload = result.payload
    } catch {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    if (!payload?.sub) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub as string },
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