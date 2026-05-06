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
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] [/api/auth/me] Request received`)
  
  try {
    const cookieHeader = req.headers.get("cookie") || ""
    console.log(`[${timestamp}] [/api/auth/me] Cookie header length: ${cookieHeader.length}`)
    console.log(`[${timestamp}] [/api/auth/me] Cookie header present: ${cookieHeader.length > 0}`)
    
    if (cookieHeader.length > 0) {
      const cookieNames = cookieHeader.split(";").map(c => c.trim().split("=")[0])
      console.log(`[${timestamp}] [/api/auth/me] Cookie names: ${JSON.stringify(cookieNames)}`)
    }

    const cookies = parseCookies(cookieHeader)
    const accessToken = cookies["access_token"]
    
    console.log(`[${timestamp}] [/api/auth/me] access_token present: ${!!accessToken}`)
    if (accessToken) {
      console.log(`[${timestamp}] [/api/auth/me] access_token length: ${accessToken.length}`)
      console.log(`[${timestamp}] [/api/auth/me] access_token preview: ${accessToken.substring(0, 20)}...`)
    }

    if (!accessToken) {
      console.log(`[${timestamp}] [/api/auth/me] NO ACCESS TOKEN - returning 401`)
      return NextResponse.json({ user: null, debug: { timestamp, hasCookie: cookieHeader.length > 0, cookieNames: Object.keys(cookies) } }, { status: 401 })
    }

    let payload: any
    try {
      const secret = getSecret()
      console.log(`[${timestamp}] [/api/auth/me] Secret available: true, length: ${secret.length}`)
      
      const result = await jwtVerify(accessToken, secret)
      payload = result.payload
      console.log(`[${timestamp}] [/api/auth/me] Token verified successfully`)
      console.log(`[${timestamp}] [/api/auth/me] Payload sub: ${payload?.sub}`)
      console.log(`[${timestamp}] [/api/auth/me] Payload email: ${payload?.email}`)
    } catch (verifyError: any) {
      console.error(`[${timestamp}] [/api/auth/me] Token verification FAILED:`, verifyError.message)
      console.error(`[${timestamp}] [/api/auth/me] Error name: ${verifyError.name}`)
      return NextResponse.json({ user: null, debug: { timestamp, tokenPresent: true, verifyError: verifyError.message } }, { status: 401 })
    }

    if (!payload?.sub) {
      console.log(`[${timestamp}] [/api/auth/me] No sub in payload - returning 401`)
      return NextResponse.json({ user: null }, { status: 401 })
    }

    console.log(`[${timestamp}] [/api/auth/me] Looking up user with id: ${payload.sub}`)
    const user = await prisma.user.findUnique({
      where: { id: payload.sub as string },
      select: { email: true, name: true, lastLoginAt: true },
    })

    if (!user) {
      console.log(`[${timestamp}] [/api/auth/me] User NOT FOUND in database`)
      return NextResponse.json({ user: null }, { status: 401 })
    }

    console.log(`[${timestamp}] [/api/auth/me] User found: ${user.email}`)
    return NextResponse.json({ user })
  } catch (error: any) {
    console.error(`[${timestamp}] [/api/auth/me] UNEXPECTED ERROR:`, error.message)
    return NextResponse.json({ user: null, debug: { timestamp, error: error.message } }, { status: 500 })
  }
}
