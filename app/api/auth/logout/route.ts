import { NextResponse, type NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { authCookies, clearAuthCookies, hashRefreshToken } from "@/lib/auth"

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(authCookies.refresh)?.value

  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashRefreshToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  await clearAuthCookies()
  return NextResponse.json({ success: true })
}
