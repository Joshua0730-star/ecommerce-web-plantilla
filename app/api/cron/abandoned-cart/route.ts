import { type NextRequest, NextResponse } from "next/server"
import { runAbandonedCartJob } from "@/lib/jobs/abandoned-cart"
import { log } from "@/lib/logger"

export const runtime = "nodejs"
export const maxDuration = 300 // 5 min — Vercel cron en plan Pro permite hasta 300s
export const dynamic = "force-dynamic"

/**
 * Vercel Cron endpoint. Se ejecuta según la programación en `vercel.json`.
 *
 * Vercel envía el header `authorization: Bearer ${CRON_SECRET}` automáticamente
 * cuando configuras la env var `CRON_SECRET`. Verificamos eso para evitar
 * invocaciones manuales no autorizadas.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization")
  const expected = process.env.CRON_SECRET

  if (expected) {
    if (authHeader !== `Bearer ${expected}`) {
      log.warn("Cron abandoned-cart: unauthorized")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  } else if (process.env.NODE_ENV === "production") {
    log.error("CRON_SECRET not set in production; refusing to run")
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 500 })
  }

  try {
    const result = await runAbandonedCartJob()
    return NextResponse.json({ ok: true, ...result })
  } catch (err) {
    log.error("Cron abandoned-cart failed", { error: (err as Error).message })
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
