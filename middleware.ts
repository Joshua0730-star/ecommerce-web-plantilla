import { NextResponse, type NextRequest } from "next/server"
import { jwtVerify } from "jose"

const protectedPages = ["/account", "/checkout", "/orders", "/wishlist"]
const protectedApi = ["/api/orders", "/api/payments", "/api/account", "/api/checkout", "/api/auth/me"]

function isProtectedApi(path: string) {
  return protectedApi.some((p) => path.startsWith(p))
}

function isProtectedPage(path: string) {
  return protectedPages.some((p) => path === p || path.startsWith(`${p}/`))
}

function getSecret() {
  const secret = process.env.ACCESS_TOKEN_SECRET
  if (!secret) throw new Error("ACCESS_TOKEN_SECRET missing")
  return new TextEncoder().encode(secret)
}

async function validateAccessToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    return payload
  } catch {
    return null
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  const needsAuth = isProtectedPage(pathname) || isProtectedApi(pathname)
  if (!needsAuth) return NextResponse.next()

  const access = req.cookies.get("access_token")?.value
  if (!access) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const url = new URL("/login", req.url)
    url.searchParams.set("next", `${pathname}${req.nextUrl.search}`)
    return NextResponse.redirect(url)
  }

  const payload = await validateAccessToken(access)
  if (!payload || !payload.sub) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const url = new URL("/login", req.url)
    url.searchParams.set("next", `${pathname}${req.nextUrl.search}`)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/account/:path*",
    "/checkout/:path*",
    "/orders/:path*",
    "/wishlist/:path*",
    "/api/orders/:path*",
    "/api/payments/:path*",
    "/api/account/:path*",
    "/api/checkout/:path*",
    "/api/auth/me",
  ],
}
