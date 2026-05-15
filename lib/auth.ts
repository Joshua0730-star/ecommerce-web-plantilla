import { cookies, headers } from "next/headers"
import { SignJWT, jwtVerify } from "jose"
import { randomBytes, createHash, scrypt as scryptCallback, timingSafeEqual } from "crypto"
import { promisify } from "util"
import { prisma } from "@/lib/prisma"

const scrypt = promisify(scryptCallback)

const ACCESS_TOKEN_TTL_SECONDS = 120 * 60 // 120 minutes
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60 // 7 days
const ACCESS_TOKEN_ALG = (process.env.ACCESS_TOKEN_ALG ?? "HS256") as "HS256"
export const ACCESS_TOKEN_TTL = ACCESS_TOKEN_TTL_SECONDS
export const REFRESH_TOKEN_TTL = REFRESH_TOKEN_TTL_SECONDS

const PASSWORD_SCHEME = "scrypt"
const SCRYPT_KEYLEN = 64

function getSecret(name: "ACCESS_TOKEN_SECRET" | "REFRESH_TOKEN_SECRET") {
  const value = process.env[name]
  if (!value) throw new Error(`Missing env ${name}`)
  return new TextEncoder().encode(value)
}

function encodeB64(input: Buffer | Uint8Array) {
  return Buffer.from(input).toString("base64url")
}

function decodeB64(input: string) {
  return Buffer.from(input, "base64url")
}


export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const derived = (await scrypt(password, salt, SCRYPT_KEYLEN)) as Buffer
  return `${PASSWORD_SCHEME}$${encodeB64(salt)}$${encodeB64(derived)}`
}

export async function verifyPassword(hash: string, password: string) {
  if (hash.startsWith("$argon2")) {
    // Legacy argon2 hashes are considered invalid in this runtime-safe build.
    return false
  }

  const [scheme, saltB64, digestB64] = hash.split("$")
  if (scheme !== PASSWORD_SCHEME || !saltB64 || !digestB64) return false

  const salt = decodeB64(saltB64)
  const expected = decodeB64(digestB64)
  const derived = (await scrypt(password, salt, expected.length)) as Buffer

  if (expected.length !== derived.length) return false
  return timingSafeEqual(expected, derived)
}

export function generateRefreshTokenString() {
  return randomBytes(48).toString("base64url")
}

export function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export async function signAccessToken(payload: { sub: string; email: string; name: string }) {
  const secret = getSecret("ACCESS_TOKEN_SECRET")
  return new SignJWT(payload)
    .setProtectedHeader({ alg: ACCESS_TOKEN_ALG })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret)
}

export async function verifyAccessToken(token: string) {
  try {
    const secret = getSecret("ACCESS_TOKEN_SECRET")
    const { payload } = await jwtVerify(token, secret)
    return payload
  } catch (error) {
    console.error("Token verification failed:", error)
    return null
  }
}

const MAX_ACTIVE_TOKENS_PER_USER = 5

export async function issueAndStoreRefreshToken(userId: string, fingerprint?: string) {
  const refreshToken = generateRefreshTokenString()
  const tokenHash = hashRefreshToken(refreshToken)
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)
  await prisma.refreshToken.create({
    data: { userId, tokenHash, expiresAt, fingerprint },
  })
  return { refreshToken, expiresAt }
}

export async function cleanupExpiredRefreshTokens(): Promise<number> {
  const result = await prisma.refreshToken.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  })
  return result.count
}

export async function pruneOldRefreshTokens(userId: string): Promise<void> {
  const activeTokens = await prisma.refreshToken.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    skip: MAX_ACTIVE_TOKENS_PER_USER,
    select: { id: true },
  })

  if (activeTokens.length === 0) return

  await prisma.refreshToken.updateMany({
    where: { id: { in: activeTokens.map((t) => t.id) } },
    data: { revokedAt: new Date() },
  })
}

export async function rotateRefreshToken(oldToken: string, userId: string, fingerprint?: string) {
  const oldHash = hashRefreshToken(oldToken)
  await prisma.refreshToken.updateMany({
    where: { tokenHash: oldHash, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
  const newToken = await issueAndStoreRefreshToken(userId, fingerprint)
  pruneOldRefreshTokens(userId).catch(() => {})
  return newToken
}

export async function findValidRefreshToken(token: string) {
  const tokenHash = hashRefreshToken(token)
  const record = await prisma.refreshToken.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
  })
  return record
}

export const authCookies = {
  access: "access_token",
  refresh: "refresh_token",
}

export function cookieOptions(maxAgeSeconds: number) {
  const isProd = process.env.NODE_ENV === "production"
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  }
}

export async function setAuthCookies(accessToken: string, refreshToken: string) {
  const store = await cookies()
  store.set(authCookies.access, accessToken, cookieOptions(ACCESS_TOKEN_TTL_SECONDS))
  store.set(authCookies.refresh, refreshToken, cookieOptions(REFRESH_TOKEN_TTL_SECONDS))
}

export async function clearAuthCookies() {
  const store = await cookies()
  store.delete(authCookies.access)
  store.delete(authCookies.refresh)
}

export async function getCurrentUserFromCookies() {
  const store = await cookies()
  const access = store.get(authCookies.access)?.value

  if (access) {
    const payload = await verifyAccessToken(access)
    if (payload?.sub) {
      try {
        const user = await prisma.user.findUnique({
          where: { id: payload.sub as string },
          select: { id: true, email: true, name: true, role: true, lastLoginAt: true },
        })
        if (user) return user
      } catch (error) {
        console.error("[Auth] Error fetching user:", error)
      }
    }
  }

  const refreshToken = store.get(authCookies.refresh)?.value
  if (!refreshToken) return null

  try {
    const record = await findValidRefreshToken(refreshToken)
    if (!record) return null

    const user = await prisma.user.findUnique({
      where: { id: record.userId },
      select: { id: true, email: true, name: true, role: true, lastLoginAt: true },
    })
    if (!user) return null

    return user
  } catch (error) {
    console.error("[Auth] Refresh failed:", error)
    return null
  }
}

export async function requireAuth() {
  const user = await getCurrentUserFromCookies()
  if (!user) {
    const { NextResponse } = await import("next/server")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  return user
}

export async function requireAdmin() {
  const user = await getCurrentUserFromCookies()
  if (!user || user.role !== "ADMIN") {
    return null
  }
  return user
}

const CART_COOKIE_NAME = "cart_session"

export function getSessionId(headersList: Awaited<ReturnType<typeof headers>>): string | null {
  return headersList.get(CART_COOKIE_NAME) || null
}
