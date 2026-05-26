import { NextResponse, type NextRequest } from "next/server"
import { ipAddress } from "@vercel/functions"
import { z } from "zod"
import { createHash, randomInt } from "crypto"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth-password"
import { rateLimit } from "@/lib/rate-limit"

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
})

const VERIFICATION_TTL_MINUTES = 15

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
  const ip = ipAddress(req)
  const { allowed } = await rateLimit(`register:${email}:${ip}`)
  if (!allowed) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true },
  })

  const passwordHash = await hashPassword(password)
  const { code, codeHash } = createCode()
  const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MINUTES * 60 * 1000)

  let userId: string

  if (existing) {
    if (existing.emailVerified) {
      return NextResponse.json({ error: "El correo ya está registrado" }, { status: 409 })
    }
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

  await prisma.verificationCode.deleteMany({
    where: { userId, purpose: "REGISTER_EMAIL", consumedAt: null },
  })
  await prisma.verificationCode.create({
    data: { userId, codeHash, purpose: "REGISTER_EMAIL", expiresAt },
  })

  // TODO: send code by email (Resend). For dev, expose code.
  const devCode = process.env.NODE_ENV === "production" ? undefined : code

  return NextResponse.json(
    { message: "Verifica tu correo con el código enviado", devCode },
    { status: 201 },
  )
}
