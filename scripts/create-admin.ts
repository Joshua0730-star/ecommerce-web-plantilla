/**
 * Crea (o promueve) un usuario con rol ADMIN.
 *
 * Uso:
 *   pnpm tsx scripts/create-admin.ts <email> <password> [nombre]
 *
 * Ejemplo:
 *   pnpm tsx scripts/create-admin.ts admin@shopyjay.com Admin123! "Admin ShopyJay"
 *
 * Si el usuario ya existe, sólo se promueve a ADMIN y se marca emailVerified.
 */
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth-password"

async function main() {
  const [, , emailArg, passwordArg, nameArg] = process.argv

  if (!emailArg || !passwordArg) {
    console.error("Uso: pnpm tsx scripts/create-admin.ts <email> <password> [nombre]")
    process.exit(1)
  }

  const email = emailArg.trim().toLowerCase()
  const name = nameArg?.trim() || "Administrador"

  if (passwordArg.length < 8) {
    console.error("La contraseña debe tener al menos 8 caracteres.")
    process.exit(1)
  }

  const passwordHash = await hashPassword(passwordArg)
  const now = new Date()

  const existing = await prisma.user.findUnique({ where: { email } })

  const user = existing
    ? await prisma.user.update({
        where: { email },
        data: {
          name,
          passwordHash,
          role: "ADMIN",
          emailVerified: existing.emailVerified ?? now,
        },
        select: { id: true, email: true, name: true, role: true },
      })
    : await prisma.user.create({
        data: {
          email,
          name,
          passwordHash,
          role: "ADMIN",
          emailVerified: now,
        },
        select: { id: true, email: true, name: true, role: true },
      })

  console.log("Admin listo:", user)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
