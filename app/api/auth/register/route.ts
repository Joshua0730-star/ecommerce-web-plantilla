import { NextResponse, type NextRequest } from "next/server"
import { ipAddress } from "@vercel/functions";
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { hashPassword, signAccessToken, issueAndStoreRefreshToken, setAuthCookies } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"
import { createHash } from "crypto"
import { randomInt } from "crypto"

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
})

const VERIFICATION_TTL_MINUTES = 15

function clientId(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? ""
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ipAddress(req) ?? "unknown"
  return { ip, fingerprint: createHash("sha256").update(`${ip}|${ua}`).digest("hex") }
}

function createCode() {
  const code = randomInt(100_000, 999_999).toString()
  const codeHash = createHash("sha256").update(code).digest("hex")
  return { code, codeHash }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", issues: parsed.error.flatten() }, { status: 400 })
  }

  const { email, name, password } = parsed.data

  const {
    fingerprint
  } = clientId(req)
  const ip = ipAddress(req);
  const { allowed } = await rateLimit(`register:${email}:${ip}`)
  if (!allowed) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, emailVerifiedAt: true },
  })

  const passwordHash = await hashPassword(password)
  const { code, codeHash } = createCode()
  const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MINUTES * 60 * 1000)

  let userId: string

  if (existing) {
    if (existing.emailVerifiedAt) {
      return NextResponse.json({ error: "El correo ya está registrado" }, { status: 409 })
    }
    // Reissue code for unverified user, refresh password
    const updated = await prisma.user.update({
      where: { email },
      data: { name, passwordHash },
      select: { id: true },
    })
    userId = updated.id
  } else {
    const user = await prisma.user.create({
      data: { email, name, passwordHash },
      select: { id: true },
    })
    userId = user.id
  }

  // Clear previous codes and store new one
  await prisma.verificationCode.deleteMany({
    where: { userId, purpose: "REGISTER_EMAIL", consumedAt: null },
  })
  await prisma.verificationCode.create({
    data: {
      userId,
      codeHash,
      purpose: "REGISTER_EMAIL",
      expiresAt,
    },
  })

  const devCode = process.env.NODE_ENV !== "production" ? code : undefined

  return NextResponse.json(
    {
      message: "Verifica tu correo con el código enviado",
      devCode,
    },
    { status: 201 },
  )
}
