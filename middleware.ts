import { NextResponse, type NextRequest } from "next/server"

const protectedApi = ["/api/orders", "/api/payments", "/api/checkout"]

function isProtectedApi(path: string) {
  return protectedApi.some((p) => path.startsWith(p))
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (!isProtectedApi(pathname)) return NextResponse.next()

  const accessToken = req.cookies.get("access_token")?.value
  if (accessToken) return NextResponse.next()

  const refreshToken = req.cookies.get("refresh_token")?.value
  if (refreshToken) {
    try {
      const res = await fetch(`${req.nextUrl.origin}/api/auth/refresh`, {
        method: "POST",
        headers: { cookie: `refresh_token=${refreshToken}` },
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.accessToken) {
          const response = NextResponse.next()
          response.cookies.set("access_token", data.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 120 * 60,
          })
          return response
        }
      }
    } catch {}
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
}

export const config = {
  matcher: ["/api/orders/:path*", "/api/payments/:path*", "/api/checkout/:path*"],
}
