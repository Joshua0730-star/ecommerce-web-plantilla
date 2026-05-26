import { NextResponse, type NextRequest } from "next/server"
import { getCurrentUserFromCookies } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { CreateAccountAddressSchema } from "@/lib/validation/schemas"
import { log } from "@/lib/logger"

export const dynamic = "force-dynamic"

export async function GET() {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json({ addresses })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromCookies()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const parsed = CreateAccountAddressSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", issues: parsed.error.flatten() },
      { status: 400 }
    )
  }

  try {
    const { isDefault, ...data } = parsed.data
    void isDefault
    const address = await prisma.address.create({
      data: {
        ...data,
        userId: user.id,
      },
    })
    return NextResponse.json({ address }, { status: 201 })
  } catch (err) {
    log.error("Failed to create address", { error: (err as Error).message, userId: user.id })
    return NextResponse.json({ error: "Error al crear la dirección" }, { status: 500 })
  }
}
