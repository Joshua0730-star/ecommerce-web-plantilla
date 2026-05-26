import type { headers } from "next/headers"
import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export { hashPassword, verifyPassword } from "@/lib/auth-password"

export async function getCurrentUserFromCookies() {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) return null

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, lastLoginAt: true },
    })
    return user
  } catch (error) {
    console.error("[Auth] Error fetching user:", error)
    return null
  }
}

export async function requireAuth() {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  return user
}

export async function requireAdmin() {
  const user = await getCurrentUserFromCookies()
  if (!user || user.role !== "ADMIN") return null
  return user
}

const CART_COOKIE_NAME = "cart_session"

export function getSessionId(headersList: Awaited<ReturnType<typeof headers>>): string | null {
  return headersList.get(CART_COOKIE_NAME) || null
}
